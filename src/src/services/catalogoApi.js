
const API_URL = import.meta.env.DEV
    ? ""
    : import.meta.env.VITE_API_URL || "";

async function consultarApi(ruta, signal) {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
        method: "GET",
        headers: {
            Accept: "application/json"
        },
        signal
    });

    if (!respuesta.ok) {
        throw new Error(`Error ${respuesta.status} al consultar ${ruta}`);
    }

    return respuesta.json();
}

export async function cargarCatalogoApi(signal) {
    const [categorias, productos] = await Promise.all([
        consultarApi("/api/v1/categorias", signal),
        consultarApi("/api/v1/productos", signal)
    ]);

    if (!Array.isArray(categorias) || !Array.isArray(productos)) {
        throw new Error("La API devolvió un formato de catálogo inesperado.");
    }

    return { categorias, productos };
}

export function obtenerProductoApi(id, signal) {
    if (id === null || id === undefined || id === "") {
        throw new Error("Se necesita un identificador de producto válido.");
    }

    return consultarApi(
        `/api/v1/productos/${encodeURIComponent(id)}`,
        signal
    );
}

// Selección de productos destacados que se muestra en Home.
export function cargarDestacadosApi(signal) {
    return consultarApi("/api/v1/productos/destacados", signal);
}

// Acepta una lista de productos, una lista de ids o un objeto que la contenga
// ({ productos }, { productoIds } o una página con { content }).
// Devuelve [{ id, producto }], donde producto es null si solo vino el id.
export function normalizarDestacados(respuesta) {
    const lista = Array.isArray(respuesta)
        ? respuesta
        : Array.isArray(respuesta?.productos)
            ? respuesta.productos
            : Array.isArray(respuesta?.productoIds)
                ? respuesta.productoIds
                : Array.isArray(respuesta?.content)
                    ? respuesta.content
                    : null;

    if (!lista) {
        throw new Error("La API devolvió un formato de destacados inesperado.");
    }

    return lista
        .map(elemento => {
            const esObjeto = elemento !== null && typeof elemento === "object";

            return {
                id: esObjeto ? elemento.id ?? elemento.productoId : elemento,
                producto: esObjeto ? elemento : null
            };
        })
        .filter(({ id }) => id !== null && id !== undefined && id !== "");
}
