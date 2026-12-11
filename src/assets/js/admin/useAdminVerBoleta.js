
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { adaptarOrden, obtenerOrden } from "../../../services/ventasApi";
import {
    calcularSubtotalCompra,
    calcularTotalCompra
} from "../tienda/compras";

function formatoPrecio(valor) {
    return "$" + Number(valor || 0).toLocaleString("es-CL");
}

function useAdminVerBoleta() {
    const { id } = useParams();
    const [boleta, setBoleta] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [noEncontrada, setNoEncontrada] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();
        setCargando(true);
        setNoEncontrada(false);
        setError("");
        setBoleta(null);

        obtenerOrden(id, controlador.signal)
            .then(orden => setBoleta(adaptarOrden(orden)))
            .catch(errorCarga => {
                if (errorCarga.name === "AbortError") return;

                if (errorCarga.status === 404) {
                    setNoEncontrada(true);
                } else {
                    setError(errorCarga.message || "No se pudo consultar la boleta.");
                }
            })
            .finally(() => {
                if (!controlador.signal.aborted) setCargando(false);
            });

        return () => controlador.abort();
    }, [id]);

    // Los importes los define el servidor; el IVA se desglosa del total.
    const subtotal = boleta ? calcularSubtotalCompra(boleta) : 0;
    const envio = boleta ? Number(boleta.envio) || 0 : 0;
    const total = boleta ? calcularTotalCompra(boleta) : 0;
    const neto = Math.round(total / 1.19);
    const iva = total - neto;

    return {
        boleta,
        cargando,
        noEncontrada,
        error,
        subtotal,
        envio,
        total,
        neto,
        iva,
        formatoPrecio
    };
}

export default useAdminVerBoleta;
