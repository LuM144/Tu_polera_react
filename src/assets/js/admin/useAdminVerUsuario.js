
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    adaptarUsuarioAdmin,
    desactivarUsuarioAdmin,
    obtenerUsuarioAdmin
} from "../../../services/adminUsuariosApi";

function useAdminVerUsuario() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [usuario, setUsuario] = useState(null);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [idCargado, setIdCargado] = useState(null);
    const cargando = idCargado !== id;
    const [eliminando, setEliminando] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        obtenerUsuarioAdmin(id, controlador.signal)
            .then(datos => setUsuario(adaptarUsuarioAdmin(datos)))
            .catch(errorCarga => {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el usuario.");
                }
            })
            .finally(() => {
                if (!controlador.signal.aborted) setIdCargado(id);
            });

        return () => controlador.abort();
    }, [id]);

    function abrirModal() {
        setMostrarModal(true);
    }

    function cerrarModal() {
        setMostrarModal(false);
    }

    async function eliminarUsuario() {
        setEliminando(true);

        try {
            await desactivarUsuarioAdmin(id);
            navigate("/admin/usuarios");
        } catch (errorEliminar) {
            setError(errorEliminar.message || "No se pudo desactivar el usuario.");
            setMostrarModal(false);
        } finally {
            setEliminando(false);
        }
    }

    return {
        usuario,
        cargando,
        eliminando,
        error,
        mostrarModal,
        abrirModal,
        cerrarModal,
        eliminarUsuario
    };
}

export default useAdminVerUsuario;
