import { useEffect, useState } from "react";
import {
    calcularPrecioDespacho,
    validarConfiguracionDespacho
} from "../tienda/despacho";
import {
    actualizarConfiguracionDespacho,
    obtenerConfiguracionDespacho
} from "../../../services/despachoApi";

const FORMULARIO_VACIO = {
    nombreCentro: "",
    direccion: "",
    latitud: "",
    longitud: "",
    precioBase: "",
    costoPorKm: "",
    tarifaMinima: "",
    tarifaMaxima: "",
    esUbicacionPrueba: true,
};

function aFormulario(configuracion) {
    return {
        nombreCentro: configuracion.nombreCentro,
        direccion: configuracion.direccion,
        latitud: String(configuracion.latitud),
        longitud: String(configuracion.longitud),
        precioBase: String(configuracion.precioBase),
        costoPorKm: String(configuracion.costoPorKm),
        tarifaMinima: configuracion.tarifaMinima === null
        ? ""
        : String(configuracion.tarifaMinima),
        tarifaMaxima: configuracion.tarifaMaxima === null
        ? ""
        : String(configuracion.tarifaMaxima),
        esUbicacionPrueba: configuracion.esUbicacionPrueba
    };
}

// Convierte el texto de un campo opcional en número o null.
function numeroOpcional(texto) {
    return texto.trim() === "" ? null : Number(texto);
}

function aConfiguracion(formulario) {
    return {
        nombreCentro: formulario.nombreCentro.trim(),
        direccion: formulario.direccion.trim(),
        latitud: Number(formulario.latitud),
        longitud: Number(formulario.longitud),
        precioBase: Number(formulario.precioBase),
        costoPorKm: Number(formulario.costoPorKm),
        tarifaMinima: numeroOpcional(formulario.tarifaMinima),
        tarifaMaxima: numeroOpcional(formulario.tarifaMaxima),
        esUbicacionPrueba: formulario.esUbicacionPrueba
    };
}

function useAdminDespacho() {
    const [formulario, setFormulario] = useState(FORMULARIO_VACIO);

    const [mensaje, setMensaje] = useState("");
    const [tipoMensaje, setTipoMensaje] = useState("info");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        const controlador = new AbortController();
        obtenerConfiguracionDespacho(controlador.signal)
        .then(configuracion => setFormulario(aFormulario(configuracion)))
        .catch(errorCarga => {
            // La cancelación al desmontar o repetir el efecto no es un error.
            if (errorCarga.name === "AbortError") return;

            setMensaje(errorCarga.message || "No se pudo cargar la configuración de despacho.");
            setTipoMensaje("danger");
        })
        .finally(() => {
            if (!controlador.signal.aborted) setCargando(false);
        });

            return () => controlador.abort();
    }, []);

    function mostrarMensaje(texto, tipo = "info") {
        setMensaje(texto);
        setTipoMensaje(tipo);
    }

    function actualizarCampo(campo, valor) {
        setFormulario(actual => ({ ...actual, [campo]: valor }));
    }

    async function guardar(evento) {
        evento.preventDefault();

        const configuracion = aConfiguracion(formulario);

        const numeros = [
            configuracion.latitud,
            configuracion.longitud,
            configuracion.precioBase,
            configuracion.costoPorKm
        ];

        if (numeros.some(numero => !Number.isFinite(numero))) {
            mostrarMensaje(
                "Revisa que los campos numéricos sean válidos.",
                "danger"
            );
            return;
        }

        const error = validarConfiguracionDespacho(configuracion);

        if (error) {
            mostrarMensaje(error, "danger");
            return;
        }

        setGuardando(true);
        try {
            const guardada = await actualizarConfiguracionDespacho(configuracion);
            setFormulario(aFormulario(guardada));
            mostrarMensaje("Configuración de despacho guardada.", "success");
        } catch (errorGuardar) {
            mostrarMensaje(errorGuardar.message || "No se pudo guardar la configuración.", "danger");
        } finally {
            setGuardando(false);
        }
    }

    // Ejemplos de precio con la configuración que se está editando.
    const configuracionActual = aConfiguracion(formulario);

    const ejemplos = [2, 5, 10, 25, 100].map(km => ({
        km,
        precio: [
            configuracionActual.precioBase,
            configuracionActual.costoPorKm
        ].every(Number.isFinite)
        ? calcularPrecioDespacho(km, configuracionActual)
        : null
    }));

    return {
        formulario,
            actualizarCampo,
            guardar,
            mensaje,
            tipoMensaje,
            ejemplos,
            cargando,
            guardando
    };
}

export default useAdminDespacho;
