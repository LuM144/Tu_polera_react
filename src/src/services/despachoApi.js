import { api } from "./api";

export function prepararDatosDireccion(destino) {
    const latitud = Number(destino?.latitud);
    const longitud = Number(destino?.longitud);

    if (
        !destino?.direccion ||
        destino.latitud === null || destino.latitud === undefined ||
        destino.longitud === null || destino.longitud === undefined ||
        !Number.isFinite(latitud) || latitud < -90 || latitud > 90 ||
        !Number.isFinite(longitud) || longitud < -180 || longitud > 180
    ) {
        throw new Error(
            "Para cotizar el despacho se necesita una dirección seleccionada en el mapa con coordenadas válidas."
        );
    }

    return {
        direccion: destino.direccion,
        latitud,
        longitud,
    };
}

export async function obtenerConfiguracionDespacho(signal) {
    const config = await api("/despacho/configuracion", { signal });

    return {
        nombreCentro: config.nombreBodega,
        direccion: config.direccionBodega,
        latitud: config.latitudBodega,
        longitud: config.longitudBodega,
        precioBase: config.precioBase,
        costoPorKm: config.costoPorKm,
        tarifaMinima: config.tarifaMinima,
        tarifaMaxima: config.tarifaMaxima,
        esUbicacionPrueba: config.esUbicacionPrueba,
        fechaActualizacion: config.fechaActualizacion,
    };
}

export async function actualizarConfiguracionDespacho(config) {
    const respuesta = await api("/despacho/configuracion", {
        metodo: "PUT",
        cuerpo: {
            nombreBodega: config.nombreCentro,
            direccionBodega: config.direccion,
            latitudBodega: Number(config.latitud),
            longitudBodega: Number(config.longitud),
            precioBase: Number(config.precioBase),
            costoPorKm: Number(config.costoPorKm),
            tarifaMinima: config.tarifaMinima,
            tarifaMaxima: config.tarifaMaxima,
            esUbicacionPrueba: Boolean(config.esUbicacionPrueba),
        },
    });

    return {
        nombreCentro: respuesta.nombreBodega,
        direccion: respuesta.direccionBodega,
        latitud: respuesta.latitudBodega,
        longitud: respuesta.longitudBodega,
        precioBase: respuesta.precioBase,
        costoPorKm: respuesta.costoPorKm,
        tarifaMinima: respuesta.tarifaMinima,
        tarifaMaxima: respuesta.tarifaMaxima,
        esUbicacionPrueba: respuesta.esUbicacionPrueba,
        fechaActualizacion: respuesta.fechaActualizacion,
    };
}

export async function cotizarDespacho(destino) {
    const cotizacion = await api("/despacho/cotizacion", {
        metodo: "POST",
        cuerpo: prepararDatosDireccion(destino),
    });

    return {
        ...cotizacion,
        tipo: cotizacion.tipoCalculo ?? cotizacion.tipo,
    };
}
