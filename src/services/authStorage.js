export const CLAVE_USUARIO = "usuarioActual";
export const CLAVE_TOKENS = "tokens";
export const EVENTO_SESION_EXPIRADA = "tu-polera:session-expired";

export function obtenerTokens() {
    try {
        const tokens = JSON.parse(localStorage.getItem(CLAVE_TOKENS) || "null");
        return tokens && typeof tokens === "object" ? tokens : null;
    } catch {
        return null;
    }
}

export function guardarTokens(tokens) {
    try {
        localStorage.setItem(CLAVE_TOKENS, JSON.stringify(tokens));
        return true;
    } catch {
        return false;
    }
}

export function obtenerUsuarioGuardado() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_USUARIO) || "null");
    } catch {
        return null;
    }
}

export function guardarUsuario(usuario) {
    try {
        localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
        return true;
    } catch {
        return false;
    }
}

export function limpiarSesion() {
    localStorage.removeItem(CLAVE_USUARIO);
    localStorage.removeItem(CLAVE_TOKENS);
}

export function notificarSesionExpirada() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
}