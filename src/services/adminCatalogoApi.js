import { api } from "./api";

export const listarProductosAdmin = signal =>
    api("/productos?incluirInactivos=true", { signal });

export const obtenerProductoAdmin = (id, signal) =>
    api(`/productos/${encodeURIComponent(id)}`, { signal });

export const crearProductoAdmin = producto =>
    api("/productos", { metodo: "POST", cuerpo: producto });

export const actualizarProductoAdmin = (id, producto) =>
    api(`/productos/${encodeURIComponent(id)}`, {
        metodo: "PUT",
        cuerpo: producto,
    });

export const desactivarProductoAdmin = id =>
    api(`/productos/${encodeURIComponent(id)}`, { metodo: "DELETE" });

export const listarCategoriasAdmin = signal =>
    api("/categorias?incluirInactivas=true", { signal });

export const obtenerCategoriaAdmin = (id, signal) =>
    api(`/categorias/${encodeURIComponent(id)}`, { signal });

export const crearCategoriaAdmin = categoria =>
    api("/categorias", { metodo: "POST", cuerpo: categoria });

export const actualizarCategoriaAdmin = (id, categoria) =>
    api(`/categorias/${encodeURIComponent(id)}`, {
        metodo: "PUT",
        cuerpo: categoria,
    });

export const eliminarCategoriaAdmin = id =>
    api(`/categorias/${encodeURIComponent(id)}`, { metodo: "DELETE" });

export const listarProductosCriticosAdmin = signal =>
    api("/productos/criticos", { signal });

export const listarProductosDestacados = signal =>
    api("/productos/destacados", { signal });

export const actualizarProductosDestacados = productoIds =>
    api("/productos/destacados", {
        metodo: "PUT",
        cuerpo: { productoIds },
    });
