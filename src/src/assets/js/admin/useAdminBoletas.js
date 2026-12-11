
import { useEffect, useState } from "react";
import { adaptarPagina, listarBoletasAdmin } from "../../../services/ventasApi";
import {
    calcularTotalCompra,
    esOrdenPagada,
    esOrdenPendiente
} from "../tienda/compras";

const TAMANO_PAGINA = 20;
const ESPERA_BUSQUEDA_MS = 350;

const RESULTADO_VACIO = {
    ordenes: [],
    pagina: 0,
    totalPaginas: 0,
    totalElementos: 0
};

function calcularTotal(boleta) {
    return calcularTotalCompra(boleta);
}

// Filtros y paginación se resuelven en el servidor (GET /api/v1/boletas).
function useAdminBoletas() {
    const [busqueda, setBusqueda] = useState("");
    const [busquedaAplicada, setBusquedaAplicada] = useState("");
    const [estado, setEstadoFiltro] = useState("todas");
    const [pagina, setPagina] = useState(0);
    const [resultado, setResultado] = useState(RESULTADO_VACIO);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    // Evita una petición por cada tecla escrita.
    useEffect(() => {
        const temporizador = setTimeout(() => {
            setBusquedaAplicada(busqueda.trim());
            setPagina(0);
        }, ESPERA_BUSQUEDA_MS);

        return () => clearTimeout(temporizador);
    }, [busqueda]);

    useEffect(() => {
        const controlador = new AbortController();
        setCargando(true);
        setError("");

        listarBoletasAdmin({
            busqueda: busquedaAplicada,
            estado,
            page: pagina,
            size: TAMANO_PAGINA,
            signal: controlador.signal
        })
            .then(datos => setResultado(adaptarPagina(datos)))
            .catch(errorCarga => {
                if (errorCarga.name === "AbortError") return;
                setResultado(RESULTADO_VACIO);
                setError(errorCarga.message || "No se pudo consultar el historial de boletas.");
            })
            .finally(() => {
                if (!controlador.signal.aborted) setCargando(false);
            });

        return () => controlador.abort();
    }, [busquedaAplicada, estado, pagina]);

    function setEstado(nuevoEstado) {
        setEstadoFiltro(nuevoEstado);
        setPagina(0);
    }

    function irAPagina(numero) {
        const maxima = Math.max(0, resultado.totalPaginas - 1);
        setPagina(Math.min(Math.max(0, numero), maxima));
    }

    const boletas = resultado.ordenes;

    // Solo cuentan las boletas de la página visible: el backend no entrega
    // conteos por estado.
    const pagadasEnPagina = boletas.filter(esOrdenPagada).length;
    const pendientesEnPagina = boletas.filter(esOrdenPendiente).length;

    return {
        busqueda,
        setBusqueda,
        estado,
        setEstado,
        boletas,
        totalElementos: resultado.totalElementos,
        pagina,
        totalPaginas: resultado.totalPaginas,
        irAPagina,
        cargando,
        error,
        pagadasEnPagina,
        pendientesEnPagina,
        calcularTotal
    };
}

export default useAdminBoletas;
