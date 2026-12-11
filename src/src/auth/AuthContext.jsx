import { useEffect, useState } from "react";
import { login, logout, obtenerPerfilActual } from "../services/authService";
import { AuthContext } from "./authContext";
import {
    EVENTO_SESION_EXPIRADA,
    limpiarSesion,
    obtenerTokens,
} from "../services/authStorage";

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let activo = true;

        async function validarSesion() {
            const tokens = obtenerTokens();

            if (!tokens?.accessToken && !tokens?.refreshToken) {
                limpiarSesion();
                setCargando(false);
                return;
            }

            try {
                const perfil = await obtenerPerfilActual();
                if (activo) setUsuario(perfil);
            } catch (error) {
                if (error.status === 400 || error.status === 401) {
                    limpiarSesion();
                }
                if (activo) setUsuario(null);
            } finally {
                if (activo) setCargando(false);
            }
        }

        function manejarExpiracion() {
            setUsuario(null);
            setCargando(false);
        }

        function manejarCambioEnOtraPestana(evento) {
            if (evento.key === "tokens" && !evento.newValue) {
                setUsuario(null);
            }
        }

        window.addEventListener(EVENTO_SESION_EXPIRADA, manejarExpiracion);
        window.addEventListener("storage", manejarCambioEnOtraPestana);
        validarSesion();

        return () => {
            activo = false;
            window.removeEventListener(EVENTO_SESION_EXPIRADA, manejarExpiracion);
            window.removeEventListener("storage", manejarCambioEnOtraPestana);
        };
    }, []);

    async function iniciarSesion(correo, password) {
        const usuarioAutenticado = await login(correo, password);
        setUsuario(usuarioAutenticado);
        return usuarioAutenticado;
    }

    async function cerrarSesion() {
        setUsuario(null);
        await logout();
    }

    return (
        <AuthContext.Provider value={{ usuario, cargando, iniciarSesion, cerrarSesion }}>
            {children}
        </AuthContext.Provider>
    );
}