// Utilidades compartidas de órdenes/boletas. Los datos reales vienen del
// backend (ventas-service) a través de services/ventasApi.js.

// Estados del backend. Si el enum del servidor se llama distinto,
// este es el único lugar que hay que ajustar.
export const ESTADO_PENDIENTE = "PENDIENTE_PAGO";
export const ESTADO_PAGADA = "PAGADA";
export const ESTADO_RECHAZADA = "RECHAZADA";
export const ESTADO_CANCELADA = "CANCELADA";
export const ESTADO_REEMBOLSADA = "REEMBOLSADA";

export const ESTADOS_FILTRO = [
    { valor: ESTADO_PENDIENTE, texto: "Pendiente de pago" },
    { valor: ESTADO_PAGADA, texto: "Pagada" },
    { valor: ESTADO_RECHAZADA, texto: "Pago rechazado" },
    { valor: ESTADO_CANCELADA, texto: "Cancelada" },
    { valor: ESTADO_REEMBOLSADA, texto: "Reembolsada" },
];

// Se aceptan alias antiguos para no romper datos previos.
const ESTADOS_PAGADOS = new Set([ESTADO_PAGADA, "APROBADA", "EXITOSA"]);
const ESTADOS_RECHAZADOS = new Set([ESTADO_RECHAZADA, "FALLIDA"]);
const ESTADOS_PENDIENTES = new Set([ESTADO_PENDIENTE, "PENDIENTE"]);

function normalizarEstado(compra) {
    return String(compra?.estado || "").trim().toUpperCase();
}

export function esOrdenPagada(compra) {
    return ESTADOS_PAGADOS.has(normalizarEstado(compra));
}

export function esOrdenPendiente(compra) {
    return ESTADOS_PENDIENTES.has(normalizarEstado(compra));
}

function humanizarEstado(estado) {
    if (!estado) return "Sin estado";
    const texto = estado.toLowerCase().replace(/_/g, " ");
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// clase: estilos de la tienda (pagada | pendiente | rechazada).
// bootstrap: color de badge para el panel de administración.
export function describirEstadoOrden(compra) {
    const estado = normalizarEstado(compra);

    if (ESTADOS_PAGADOS.has(estado)) {
        return { texto: "Pagada", clase: "pagada", bootstrap: "success" };
    }

    if (ESTADOS_RECHAZADOS.has(estado)) {
        return { texto: "Pago rechazado", clase: "rechazada", bootstrap: "danger" };
    }

    if (estado === ESTADO_CANCELADA) {
        return { texto: "Cancelada", clase: "rechazada", bootstrap: "secondary" };
    }

    if (estado === ESTADO_REEMBOLSADA) {
        return { texto: "Reembolsada", clase: "rechazada", bootstrap: "secondary" };
    }

    if (ESTADOS_PENDIENTES.has(estado)) {
        return { texto: "Pendiente de pago", clase: "pendiente", bootstrap: "warning" };
    }

    return { texto: humanizarEstado(estado), clase: "pendiente", bootstrap: "secondary" };
}

export function formatearFecha(fecha) {
    const objeto = new Date(fecha);
    if (Number.isNaN(objeto.getTime())) return String(fecha ?? "");
    return objeto.toLocaleDateString("es-CL", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

function numeroServidor(valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : null;
}

// Subtotal de productos. Se prefiere el valor calculado por el servidor.
export function calcularSubtotalCompra(compra) {
    const delServidor = numeroServidor(compra?.subtotal);
    if (delServidor !== null) return delServidor;

    return (compra?.items || []).reduce((total, item) => {
        const subtotalItem = numeroServidor(item.subtotal);
        if (subtotalItem !== null) return total + subtotalItem;
        return total + (Number(item.precio) || 0) * (Number(item.cantidad) || 0);
    }, 0);
}

// Total de la orden. Se prefiere el total del servidor; solo si no viene
// se reconstruye como subtotal + despacho.
export function calcularTotalCompra(compra) {
    const delServidor = numeroServidor(compra?.total);
    if (delServidor !== null) return delServidor;

    return calcularSubtotalCompra(compra) + (Number(compra?.envio) || 0);
}
