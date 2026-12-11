import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../auth/useAuth";
import { adaptarOrden, listarMisOrdenes, obtenerOrden } from "../../../services/ventasApi";
import {
    calcularTotalCompra,
    describirEstadoOrden,
    formatearFecha,
} from "./compras";

export { formatearFecha };

export function describirEstado(compra) {
    return describirEstadoOrden(compra);
}

function useMisCompras() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { usuario } = useAuth();
    const [compras, setCompras] = useState([]);
    const [compraSeleccionada, setCompraSeleccionada] = useState(
        location.state?.orden ? adaptarOrden(location.state.orden) : null
    );
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!usuario) {
            navigate("/login", { replace: true });
            return undefined;
        }

        const controlador = new AbortController();
        setCargando(true);
        setError("");

        const cargar = id
            ? obtenerOrden(id, controlador.signal).then(orden => {
                setCompraSeleccionada(adaptarOrden(orden));
            })
            : listarMisOrdenes({ page: 0, size: 20, signal: controlador.signal })
                .then(pagina => {
                    const ordenes = Array.isArray(pagina?.content) ? pagina.content : [];
                    setCompras(ordenes.map(adaptarOrden));
                });

        cargar.catch(errorCarga => {
            if (errorCarga.name !== "AbortError") {
                setError(errorCarga.message || "No se pudo consultar el historial.");
            }
        }).finally(() => {
            if (!controlador.signal.aborted) setCargando(false);
        });

        return () => controlador.abort();
    }, [id, navigate, usuario]);

    return {
        usuario,
        compras,
        compraSeleccionada,
        id,
        cargando,
        error,
        disponible: true,
        calcularTotalCompra,
    };
}

export default useMisCompras;
