
import { useEffect, useState } from "react";
import {
    UMBRAL_STOCK_INICIAL,
    migrarProducto,
    normalizarCategoria,
    obtenerNombreCategoria,
    obtenerStockTotal
} from "../tienda/catalogo";
import {
    listarCategoriasAdmin,
    listarProductosAdmin
} from "../../../services/adminCatalogoApi";

function useAdminProductos() {
    const [categorias, setCategorias] = useState([]);
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        Promise.all([
            listarCategoriasAdmin(controlador.signal),
            listarProductosAdmin(controlador.signal)
        ]).then(([categoriasApi, productosApi]) => {
            if (!Array.isArray(categoriasApi) || !Array.isArray(productosApi)) {
                throw new Error("El servidor devolvió datos de catálogo inválidos.");
            }

            const categoriasNormalizadas = categoriasApi.map(normalizarCategoria);
            setCategorias(categoriasNormalizadas);
            setProductos(productosApi.map(producto =>
                migrarProducto(producto, categoriasNormalizadas)
            ));
        }).catch(errorCarga => {
            if (errorCarga.name !== "AbortError") {
                setError(errorCarga.message || "No se pudo cargar el catálogo administrativo.");
            }
        }).finally(() => {
            if (!controlador.signal.aborted) setCargando(false);
        });

        return () => controlador.abort();
    }, []);

    // Estado de stock de cada producto para mostrarlo en la tabla.
    function obtenerEstadoStock(producto) {
        const variantes = Object.values(producto.tallas ?? {});
        const umbralProducto = Number(producto.stockCritico);
        const umbral = Number.isFinite(umbralProducto)
            ? umbralProducto
            : UMBRAL_STOCK_INICIAL;

        if (variantes.length === 0 || obtenerStockTotal(producto) === 0) {
            return { texto: "Agotado", clase: "danger" };
        }

        const hayAgotadas = variantes.some(variante => variante.stock === 0);
        const hayBajas = variantes.some(variante => variante.stock <= umbral);

        if (hayAgotadas || hayBajas) {
            return { texto: "Stock crítico", clase: "warning" };
        }

        return { texto: "Disponible", clase: "success" };
    }

    return {
        productos,
        categorias,
        cargando,
        error,
        obtenerNombreCategoria: producto =>
            obtenerNombreCategoria(categorias, producto),
        obtenerStockTotal,
        obtenerEstadoStock
    };
}

export default useAdminProductos;
