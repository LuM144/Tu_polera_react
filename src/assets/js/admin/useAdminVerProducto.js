
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    listarTallas,
    migrarProducto,
    normalizarCategoria,
    obtenerCategoria
} from "../tienda/catalogo";
import {
    desactivarProductoAdmin,
    listarCategoriasAdmin,
    obtenerProductoAdmin
} from "../../../services/adminCatalogoApi";

function useAdminVerProducto() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [categorias, setCategorias] = useState([]);
    const [producto, setProducto] = useState(null);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [eliminando, setEliminando] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        async function cargarDatos() {
            setCargando(true);
            setError("");

            try {
                const categoriasApi = await listarCategoriasAdmin(controlador.signal);
                const categoriasNormalizadas = categoriasApi.map(normalizarCategoria);
                const productoApi = await obtenerProductoAdmin(id, controlador.signal);

                setCategorias(categoriasNormalizadas);
                setProducto(migrarProducto(productoApi, categoriasNormalizadas));
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el producto.");
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargarDatos();
        return () => controlador.abort();
    }, [id]);

    const categoria = producto
        ? obtenerCategoria(categorias, producto.categoriaId)
        : null;

    const tallas = producto ? listarTallas(producto, categoria) : [];

    async function eliminarProducto() {
        setEliminando(true);

        try {
            await desactivarProductoAdmin(id);
            navigate("/admin/productos");
        } catch (errorEliminar) {
            setError(errorEliminar.message || "No se pudo desactivar el producto.");
            setMostrarModal(false);
        } finally {
            setEliminando(false);
        }
    }

    function abrirModal() {
        setMostrarModal(true);
    }

    function cerrarModal() {
        setMostrarModal(false);
    }

    return {
        producto,
        categoria,
        tallas,
        cargando,
        eliminando,
        error,
        mostrarModal,
        eliminarProducto,
        abrirModal,
        cerrarModal
    };
}

export default useAdminVerProducto;
