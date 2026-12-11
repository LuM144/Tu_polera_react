
import { useEffect, useState } from "react";
import {
    migrarProducto,
    normalizarCategoria,
    obtenerCategoria,
    obtenerStockTalla
} from "../tienda/catalogo";
import {
    listarCategoriasAdmin,
    listarProductosCriticosAdmin
} from "../../../services/adminCatalogoApi";

function useAdminProductosCriticos() {
    const [criticos, setCriticos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        async function cargarCriticos() {
            try {
                const [productosApi, categoriasApi] = await Promise.all([
                    listarProductosCriticosAdmin(controlador.signal),
                    listarCategoriasAdmin(controlador.signal)
                ]);
                const categorias = categoriasApi.map(normalizarCategoria);
                const variantesCriticas = productosApi.flatMap(productoApi => {
                    const producto = migrarProducto(productoApi, categorias);
                    const categoria = obtenerCategoria(categorias, producto.categoriaId);
                    const tallas = productoApi.tallasCriticas?.length
                        ? productoApi.tallasCriticas
                        : Object.keys(producto.tallas).filter(talla =>
                            obtenerStockTalla(producto, talla) <= producto.stockCritico
                        );

                    return tallas.map(talla => {
                        const stock = obtenerStockTalla(producto, talla);
                        return {
                            producto,
                            categoria,
                            talla,
                            stock,
                            agotado: stock === 0
                        };
                    });
                });

                setCriticos(variantesCriticas);
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el stock crítico.");
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargarCriticos();
        return () => controlador.abort();
    }, []);

    const agotados = criticos.filter(item => item.agotado);
    const stockBajo = criticos.filter(item => !item.agotado);

    return {
        criticos,
        agotados,
        stockBajo,
        cargando,
        error
    };
}

export default useAdminProductosCriticos;
