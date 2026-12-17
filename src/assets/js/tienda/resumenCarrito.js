import { useEffect, useState } from "react";
import { leerJSON, obtenerPrecioFinal } from "./catalogo";

// Evento que se dispara cada vez que cambia el carrito guardado, para que
// la barra de navegación se actualice sin recargar la página.
export const EVENTO_CARRITO = "carrito-actualizado";

export function notificarCambioCarrito() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(EVENTO_CARRITO));
    }
}

// Calcula unidades, líneas y total a partir del carrito guardado.
export function calcularResumenCarrito(carrito) {
    const lista = Array.isArray(carrito) ? carrito : [];

    const lineas = lista.map((producto, indice) => {
        const cantidad = Math.max(1, Number(producto?.cantidad) || 1);
        const precioUnitario = obtenerPrecioFinal(producto);

        return {
            clave: `${producto?.id ?? producto?.nombre ?? "producto"}-${producto?.talla ?? ""}-${indice}`,
            nombre: producto?.nombre || "Producto",
            talla: producto?.talla || "",
            cantidad,
            precioUnitario,
            subtotal: precioUnitario * cantidad
        };
    });

    return {
        lineas,
        unidades: lineas.reduce((suma, linea) => suma + linea.cantidad, 0),
        total: lineas.reduce((suma, linea) => suma + linea.subtotal, 0)
    };
}

function leerResumen() {
    return calcularResumenCarrito(leerJSON("carrito", []));
}

// Resumen del carrito que se mantiene al día con los cambios de esta
// pestaña (evento propio) y de otras pestañas (evento "storage").
export default function useResumenCarrito() {
    const [resumen, setResumen] = useState(leerResumen);

    useEffect(() => {
        function actualizar() {
            setResumen(leerResumen());
        }

        window.addEventListener(EVENTO_CARRITO, actualizar);
        window.addEventListener("storage", actualizar);

        return () => {
            window.removeEventListener(EVENTO_CARRITO, actualizar);
            window.removeEventListener("storage", actualizar);
        };
    }, []);

    return resumen;
}
