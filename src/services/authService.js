import { api } from "./api";
import {
  limpiarSesion,
  guardarTokens,
  guardarUsuario,
  obtenerTokens,
} from "./authStorage";

// Convierte la respuesta del backend a la forma que ya usa el resto de la app.
function adaptarUsuario(u) {
  return {
    id: u.id,
    nombre: [u.nombre, u.apellidos].filter(Boolean).join(" "),
    correo: u.correo,
    rut: u.run,
    region: u.region,
    comuna: u.comuna,
    idRegion: u.idRegion,
    idComuna: u.idComuna,
    direccion: u.direccion,
    fechaNacimiento: u.fechaNacimiento,
    rol: String(u.rol).toLowerCase(),
    activo: u.activo,
  };
}

export async function login(correo, password) {
  const r = await api("/auth/login", { metodo: "POST", cuerpo: { correo, password } });
  const usuario = adaptarUsuario(r.usuario);

  if (!guardarTokens({ accessToken: r.accessToken, refreshToken: r.refreshToken }) ||
      !guardarUsuario(usuario)) {
    limpiarSesion();
    throw new Error("No se pudo guardar la sesión en este navegador.");
  }

  return usuario;
}

export function registrar(datos) {
  // datos: { run, nombre, apellidos, correo, password, fechaNacimiento, direccion, idRegion, idComuna }
  return api("/auth/register", { metodo: "POST", cuerpo: datos });
}

export function tokenActual() {
  return obtenerTokens()?.accessToken ?? null;
}

export async function obtenerPerfilActual() {
  const usuario = adaptarUsuario(await api("/auth/me"));

  if (!guardarUsuario(usuario)) {
    throw new Error("No se pudo guardar el perfil de la sesión.");
  }

  return usuario;
}

export async function logout() {
  const refreshToken = obtenerTokens()?.refreshToken;
  limpiarSesion();

  if (refreshToken) {
    try {
      await api("/auth/logout", {
        metodo: "POST",
        cuerpo: { refreshToken },
      });
    } catch {
      // La sesión local ya quedó cerrada aunque el servidor no responda.
    }
  }
}