
import { useEffect, useMemo, useState } from "react";
import { adaptarPagina, listarBoletasAdmin } from "../../../services/ventasApi";
import {
    ESTADO_PAGADA,
    ESTADO_PENDIENTE,
    calcularTotalCompra
} from "../tienda/compras";

const TAMANO_PAGINA = 100;
const MAXIMO_PAGINAS = 50;

// No existe un endpoint de reportes: se recorren las boletas pagadas
// (el servidor ya filtra por estado) y se agregan aquí.
async function cargarBoletasPagadas(signal) {
    const ordenes = [];
    let pagina = 0;
    let totalPaginas = 1;
    let truncado = false;

    while (pagina < totalPaginas) {
        if (pagina >= MAXIMO_PAGINAS) {
            truncado = true;
            break;
        }

        const datos = adaptarPagina(
            await listarBoletasAdmin({
                estado: ESTADO_PAGADA,
                page: pagina,
                size: TAMANO_PAGINA,
                signal
            })
        );

        ordenes.push(...datos.ordenes);
        totalPaginas = datos.totalPaginas;
        pagina += 1;
    }

    return { ordenes, truncado };
}

async function contarPendientes(signal) {
    const datos = adaptarPagina(
        await listarBoletasAdmin({
            estado: ESTADO_PENDIENTE,
            page: 0,
            size: 1,
            signal
        })
    );

    return datos.totalElementos;
}

function useAdminReportes() {
    const [datos, setDatos] = useState({ pagadas: [], pendientes: 0, truncado: false });
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();
        setCargando(true);
        setError("");

        Promise.all([
            cargarBoletasPagadas(controlador.signal),
            contarPendientes(controlador.signal)
        ])
            .then(([pagadas, pendientes]) => {
                setDatos({
                    pagadas: pagadas.ordenes,
                    truncado: pagadas.truncado,
                    pendientes
                });
            })
            .catch(errorCarga => {
                if (errorCarga.name === "AbortError") return;
                setError(errorCarga.message || "No se pudieron cargar los reportes.");
            })
            .finally(() => {
                if (!controlador.signal.aborted) setCargando(false);
            });

        return () => controlador.abort();
    }, []);

    const { pagadas, pendientes, truncado } = datos;

    const resumen = useMemo(() => {
        // Solo las boletas pagadas se contabilizan como ventas.
        const totalVendido = pagadas.reduce(
            (total, boleta) => total + calcularTotalCompra(boleta),
            0
        );

        let unidadesVendidas = 0;
        const productos = new Map();

        pagadas.forEach(boleta => {
            (boleta.items || []).forEach(item => {
                const cantidad = Number(item.cantidad) || 0;
                const clave = item.productoId ?? item.nombre ?? "sin-nombre";
                const actual = productos.get(clave) || {
                    clave,
                    nombre: item.nombre || "Producto sin nombre",
                    cantidad: 0,
                    total: 0
                };

                actual.cantidad += cantidad;
                actual.total += Number(item.subtotal) || 0;
                unidadesVendidas += cantidad;
                productos.set(clave, actual);
            });
        });

        return {
            totalVendido,
            unidadesVendidas,
            listaProductos: [...productos.values()].sort(
                (a, b) => b.cantidad - a.cantidad
            )
        };
    }, [pagadas]);

    return {
        cargando,
        error,
        truncado,
        totalVendido: resumen.totalVendido,
        pagadas,
        pendientes,
        unidadesVendidas: resumen.unidadesVendidas,
        listaProductos: resumen.listaProductos
    };
}

export default useAdminReportes;
