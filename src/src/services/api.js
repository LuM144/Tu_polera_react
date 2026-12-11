import {
  limpiarSesion,
  notificarSesionExpirada,
  obtenerTokens,
  guardarTokens,
} from "./authStorage";

export const API_URL = import.meta.env.DEV
  ? ""
  : import.meta.env.VITE_API_URL || "";

const RUTAS_AUTH_PUBLICAS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
]);

let renovacionEnCurso = null;

function crearError(respuesta, datos) {
  const error = new Error(
    datos?.mensaje || datos?.message || datos?.error || `Error ${respuesta.status}`
  );
  error.status = respuesta.status;
  error.detalle = datos;
  return error;
}

async function leerRespuesta(respuesta) {
  if (respuesta.status === 204) {
    return null;
  }

  return respuesta.json().catch(() => null);
}

async function enviar(ruta, opciones, token) {
  const { metodo = "GET", cuerpo, signal } = opciones;
  const headers = { Accept: "application/json" };

  if (cuerpo !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(`${API_URL}/api/v1${ruta}`, {
    method: metodo,
    headers,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal,
  });
}

function renovarAccessToken() {
  if (!renovacionEnCurso) {
    renovacionEnCurso = (async () => {
      const refreshToken = obtenerTokens()?.refreshToken;

      if (!refreshToken) {
        throw crearError({ status: 401 }, null);
      }

      const respuesta = await fetch(`${API_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      });
      const datos = await leerRespuesta(respuesta);

      if (!respuesta.ok || !datos?.accessToken || !datos?.refreshToken) {
        throw crearError(respuesta, datos);
      }

      if (!guardarTokens({
        accessToken: datos.accessToken,
        refreshToken: datos.refreshToken,
      })) {
        throw new Error("No se pudieron guardar los tokens renovados.");
      }

      return datos.accessToken;
    })().finally(() => {
      renovacionEnCurso = null;
    });
  }

  return renovacionEnCurso;
}

export async function api(ruta, opciones = {}) {
  const rutaAuth = RUTAS_AUTH_PUBLICAS.has(ruta);
  const necesitaToken = !rutaAuth;
  let token = opciones.token ?? (necesitaToken ? obtenerTokens()?.accessToken : null);
  let respuesta = await enviar(ruta, opciones, token);

  if (respuesta.status === 401 && necesitaToken && !opciones.signal?.aborted) {
    try {
      token = await renovarAccessToken();
      respuesta = await enviar(ruta, opciones, token);
    } catch (error) {
      if (error.status === 400 || error.status === 401) {
        limpiarSesion();
        notificarSesionExpirada();
      }
      throw error;
    }
  }

  const datos = await leerRespuesta(respuesta);

  if (respuesta.status === 401 && necesitaToken) {
    limpiarSesion();
    notificarSesionExpirada();
  }

  if (!respuesta.ok) {
    throw crearError(respuesta, datos);
  }

  return datos;
}