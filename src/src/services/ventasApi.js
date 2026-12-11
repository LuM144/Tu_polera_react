import { api } from "./api";

export const crearOrden = datos =>
    api("/boletas", { metodo: "POST", cuerpo: datos });

export const listarMisOrdenes = ({ page = 0, size = 20, signal } = {}) =>
    api(`/boletas/mias?page=${page}&size=${size}`, { signal });

export const obtenerOrden = (id, signal) =>
    api(`/boletas/${encodeURIComponent(id)}`, { signal });

function numeroONulo(valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : null;
}

export function adaptarOrden(orden) {
    const comprador = orden.comprador;
    const esObjeto = comprador && typeof comprador === "object";

    return {
        ...orden,
        fecha: orden.fechaCreacion ?? orden.fecha,
        comprador: esObjeto
            ? [comprador.nombre, comprador.apellido].filter(Boolean).join(" ")
            : String(comprador ?? ""),
        rut: esObjeto ? comprador.run || comprador.rut || "" : orden.rut || "",
        correo: esObjeto ? comprador.correo || comprador.email || "" : "",
        estado: String(orden.estado || "").toUpperCase(),
        envio: Number(orden.envio) || 0,
        items: (orden.items || []).map(item => {
            const precio = Number(item.precioUnitario ?? item.precio) || 0;
            const cantidad = Number(item.cantidad) || 0;

            return {
                ...item,
                precio,
                subtotal: numeroONulo(item.subtotal) ?? precio * cantidad,
            };
        }),
    };
}

// Normaliza una página de Spring (clásica: content/totalPages/totalElements/number,
// o la nueva con los metadatos dentro de "page").
export function adaptarPagina(pagina) {
    const contenido = Array.isArray(pagina?.content)
        ? pagina.content
        : Array.isArray(pagina)
            ? pagina
            : [];
    const meta = pagina?.page && typeof pagina.page === "object" ? pagina.page : pagina;

    return {
        ordenes: contenido.map(adaptarOrden),
        pagina: numeroONulo(meta?.number) ?? 0,
        totalPaginas: numeroONulo(meta?.totalPages) ?? (contenido.length ? 1 : 0),
        totalElementos: numeroONulo(meta?.totalElements) ?? contenido.length,
    };
}

export const listarBoletasAdmin = ({ busqueda, estado, page = 0, size = 20, signal } = {}) => {
    const parametros = new URLSearchParams({ page: String(page), size: String(size) });
    if (busqueda?.trim()) parametros.set("busqueda", busqueda.trim());
    if (estado && estado !== "todas") parametros.set("estado", estado);
    return api(`/boletas?${parametros.toString()}`, { signal });
};
