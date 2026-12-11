import { useEffect, useState } from "react";
import { adaptarUsuarioAdmin, listarUsuariosAdmin } from "../../../services/adminUsuariosApi";

function useAdminUsuarios() {
    const [usuarios, setUsuarios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        listarUsuariosAdmin(controlador.signal).then(datos => {
            if (!Array.isArray(datos)) {
                throw new Error("El servidor devolvió usuarios inválidos.");
            }
            setUsuarios(datos.map(adaptarUsuarioAdmin));
        }).catch(errorCarga => {
            if (errorCarga.name !== "AbortError") {
                setError(errorCarga.message || "No se pudieron cargar los usuarios.");
            }
        }).finally(() => {
            if (!controlador.signal.aborted) setCargando(false);
        });

        return () => controlador.abort();
    }, []);

    return {
        usuarios,
        cargando,
        error
    };
}

export default useAdminUsuarios;