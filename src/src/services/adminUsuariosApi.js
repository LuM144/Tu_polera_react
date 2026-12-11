import { api } from "./api";

export const listarUsuariosAdmin = signal => api("/usuarios", { signal });

export const obtenerUsuarioAdmin = (id, signal) =>
    api(`/usuarios/${encodeURIComponent(id)}`, { signal });

export const crearUsuarioAdmin = usuario =>
    api("/usuarios", { metodo: "POST", cuerpo: usuario });

export const actualizarUsuarioAdmin = (id, usuario) =>
    api(`/usuarios/${encodeURIComponent(id)}`, {
        metodo: "PUT",
        cuerpo: usuario,
    });

export const desactivarUsuarioAdmin = id =>
    api(`/usuarios/${encodeURIComponent(id)}`, { metodo: "DELETE" });

export function adaptarUsuarioAdmin(usuario) {
    return {
        ...usuario,
        nombreCompleto: [usuario.nombre, usuario.apellidos].filter(Boolean).join(" "),
        rut: usuario.run,
        rolTexto: String(usuario.rol || "").toLowerCase(),
    };
}
