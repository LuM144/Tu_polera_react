import { useEffect, useMemo, useState } from "react";
import {
    actualizarProductosDestacados,
    listarProductosAdmin,
    listarProductosDestacados
} from "../../../services/adminCatalogoApi";
import { normalizarDestacados } from "../../../services/catalogoApi";

function claves(ids) {
    return ids.map(String).sort();
}

function useAdminProductosDestacados() {
    const [productos, setProductos] = useState([]);
    const [seleccion, setSeleccion] = useState([]);
    const [guardadas, setGuardadas] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        async function cargar() {
            try {
                const [listaProductos, respuestaDestacados] = await Promise.all([
                    listarProductosAdmin(controlador.signal),
                    listarProductosDestacados(controlador.signal)
                ]);

                // Solo los productos activos pueden destacarse.
                const activos = (Array.isArray(listaProductos) ? listaProductos : [])
                    .filter(producto => producto.activo !== false)
                    .sort((a, b) =>
                        String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es")
                    );
                const idsActivos = new Set(activos.map(producto => String(producto.id)));
                const ids = normalizarDestacados(respuestaDestacados)
                    .map(({ id }) => id)
                    .filter(id => idsActivos.has(String(id)));

                setProductos(activos);
                setSeleccion(ids);
                setGuardadas(ids);
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar la selección de destacados.");
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargar();
        return () => controlador.abort();
    }, []);

    const seleccionados = useMemo(
        () => new Set(seleccion.map(String)),
        [seleccion]
    );

    const textoBusqueda = busqueda.trim().toLowerCase();
    const productosVisibles = productos.filter(producto =>
        !textoBusqueda ||
        String(producto.nombre ?? "").toLowerCase().includes(textoBusqueda) ||
        String(producto.codigo ?? "").toLowerCase().includes(textoBusqueda)
    );

    const hayCambios =
        JSON.stringify(claves(seleccion)) !== JSON.stringify(claves(guardadas));

    function estaSeleccionado(id) {
        return seleccionados.has(String(id));
    }

    function alternar(id) {
        setMensaje("");
        setSeleccion(actual =>
            actual.some(elemento => String(elemento) === String(id))
                ? actual.filter(elemento => String(elemento) !== String(id))
                : [...actual, id]
        );
    }

    function descartar() {
        setSeleccion(guardadas);
        setMensaje("");
        setError("");
    }

    async function guardar() {
        if (guardando || !hayCambios) return;

        setGuardando(true);
        setError("");
        setMensaje("");

        try {
            await actualizarProductosDestacados(
                seleccion.map(id => Number.isFinite(Number(id)) ? Number(id) : id)
            );
        } catch (errorGuardado) {
            setError(errorGuardado.message || "No se pudo guardar la selección.");
            setGuardando(false);
            return;
        }

        // Se vuelve a pedir la lista para mostrar lo que realmente quedó publicado.
        try {
            const idsActivos = new Set(productos.map(producto => String(producto.id)));
            const ids = normalizarDestacados(await listarProductosDestacados())
                .map(({ id }) => id)
                .filter(id => idsActivos.has(String(id)));

            setSeleccion(ids);
            setGuardadas(ids);
            setMensaje(`Selección guardada: ${ids.length} producto(s) destacado(s).`);
        } catch {
            setGuardadas(seleccion);
            setMensaje("Selección guardada, pero no se pudo verificar la lista publicada.");
        } finally {
            setGuardando(false);
        }
    }

    return {
        productosVisibles,
        totalProductos: productos.length,
        totalSeleccionados: seleccion.length,
        busqueda,
        setBusqueda,
        estaSeleccionado,
        alternar,
        hayCambios,
        cargando,
        guardando,
        error,
        mensaje,
        guardar,
        descartar
    };
}

export default useAdminProductosDestacados;
