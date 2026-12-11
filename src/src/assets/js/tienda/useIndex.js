
import { useEffect, useState } from "react";
import { images } from "../../../data/imagenes";
import {
    migrarProducto,
    normalizarCategoria,
    obtenerRutaImagen as resolverImagen
} from "./catalogo";
import {
    cargarCatalogoApi,
    cargarDestacadosApi,
    normalizarDestacados
} from "../../../services/catalogoApi";

const noticiasIniciales = [
    {
        id: 1,
        titulo: "Compara tus medidas",
        descripcion: "En cada producto puedes ingresar tus medidas y ver en cuánto se diferencian de las de la prenda.",
        imagen: images.imagen1,
        enlace: "/productos"
    },
    {
        id: 2,
        titulo: "Descuentos en prendas seleccionadas",
        descripcion: "Revisa los productos con descuento y encuentra básicos a mejor precio.",
        imagen: images.imagen3,
        enlace: "/productos?descuento=25"
    },
    {
        id: 3,
        titulo: "Despacho según tu dirección",
        descripcion: "Ingresa tu dirección en el carrito y conoce el costo estimado de despacho antes de pagar.",
        imagen: images.imagen5,
        enlace: "/carrito"
    }
];

const bannersIniciales = [
    {
        id: 1,
        titulo: "Básicos para todos los días",
        descripcion: "Poleras, polerones y gorras cómodas a precios accesibles.",
        imagen: images.imagen1
    },
    {
        id: 2,
        titulo: "Elige con información clara",
        descripcion: "Cada prenda indica sus tallas, medidas y unidades disponibles.",
        imagen: images.imagen3
    },
    {
        id: 3,
        titulo: "Despacho a todo Chile",
        descripcion: "Calcula el costo de envío según tu dirección antes de comprar.",
        imagen: images.imagen5
    }
];

// Convierte la respuesta de /productos/destacados en productos listos para
// mostrar. Se prefiere el dato del catálogo público; si el producto no está
// ahí, se usa el que vino en la respuesta (si venía completo).
function resolverDestacados(respuesta, productosApi, categoriasApi) {
    const delCatalogo = new Map(
        productosApi.map(producto => [String(producto.id), producto])
    );

    return normalizarDestacados(respuesta)
        .map(({ id, producto }) =>
            delCatalogo.get(String(id)) ??
            (producto ? migrarProducto(producto, categoriasApi) : null)
        )
        .filter(producto => producto && producto.activo !== false);
}

export default function useIndex() {
    const [productos, setProductos] = useState([]);
    const [productosDestacados, setProductosDestacados] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [errorDestacados, setErrorDestacados] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        async function cargarDatos() {
            try {
                // Los destacados se piden aparte: si fallan, las categorías
                // y el catálogo igual se muestran.
                const [resultadoCatalogo, resultadoDestacados] = await Promise.allSettled([
                    cargarCatalogoApi(controlador.signal),
                    cargarDestacadosApi(controlador.signal)
                ]);

                if (controlador.signal.aborted) return;

                if (resultadoCatalogo.status === "rejected") {
                    setError(
                        resultadoCatalogo.reason?.message ||
                        "No se pudo cargar el catálogo."
                    );
                    return;
                }

                const catalogo = resultadoCatalogo.value;
                const categoriasApi = catalogo.categorias
                    .filter(categoria => categoria.activa !== false)
                    .map(normalizarCategoria);
                const productosApi = catalogo.productos
                    .filter(producto => producto.activo !== false)
                    .map(producto => migrarProducto(producto, categoriasApi));

                setCategorias(categoriasApi);
                setProductos(productosApi);

                if (resultadoDestacados.status === "rejected") {
                    setErrorDestacados(
                        resultadoDestacados.reason?.message ||
                        "No se pudieron cargar los productos destacados."
                    );
                    return;
                }

                try {
                    setProductosDestacados(
                        resolverDestacados(
                            resultadoDestacados.value,
                            productosApi,
                            categoriasApi
                        )
                    );
                } catch (errorDestacado) {
                    setErrorDestacados(
                        errorDestacado.message ||
                        "No se pudieron cargar los productos destacados."
                    );
                }
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el catálogo.");
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargarDatos();
        return () => controlador.abort();
    }, []);

    function obtenerPrecioFinal(producto) {
        const precio = Number(producto.precio) || 0;
        const descuento = Number(producto.descuento) || 0;

        return precio - (precio * descuento / 100);
    }

    function formatearPrecio(precio) {
        return Number(precio).toLocaleString("es-CL", {
            maximumFractionDigits: 0
        });
    }

    function obtenerRutaImagen(ruta) {
        return resolverImagen(ruta);
    }

    return {
        productos,
        productosDestacados,
        categorias,
        cargando,
        error,
        errorDestacados,
        bannersIniciales,
        noticiasIniciales,
        obtenerPrecioFinal,
        formatearPrecio,
        obtenerRutaImagen
    };
}
