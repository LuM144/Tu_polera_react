import { useEffect, useState } from "react";
import {
    listarProductosAdmin,
    listarProductosCriticosAdmin
} from "../../../services/adminCatalogoApi";
import { listarUsuariosAdmin } from "../../../services/adminUsuariosApi";
import { adaptarPagina, listarBoletasAdmin } from "../../../services/ventasApi";
import { ESTADO_PENDIENTE } from "../tienda/compras";

const ACCESOS = [
    {
        titulo: "Administrar productos",
        descripcion: "Agregar, editar y desactivar productos.",
        icono: "caja",
        ruta: "/admin/productos"
    },
    {
        titulo: "Productos críticos",
        descripcion: "Revisar tallas agotadas o con stock bajo.",
        icono: "alerta",
        ruta: "/admin/productos-criticos"
    },
    {
        titulo: "Categorías y atributos",
        descripcion: "Configurar tallas, atributos y medidas.",
        icono: "etiqueta",
        ruta: "/admin/categorias"
    },
    {
        titulo: "Centro de distribución",
        descripcion: "Configurar el origen y las tarifas de despacho.",
        icono: "camion",
        ruta: "/admin/despacho"
    },
    {
        titulo: "Administrar usuarios",
        descripcion: "Consultar y gestionar cuentas.",
        icono: "usuarios",
        ruta: "/admin/usuarios"
    },
    {
        titulo: "Boletas y ventas",
        descripcion: "Consultar órdenes, boletas y reportes de ventas.",
        icono: "recibo",
        ruta: "/admin/boletas"
    }
];

// Un fallo en ventas no debe ocultar el resto del resumen.
async function cargarResumenVentas(signal) {
    try {
        const [total, pendientes] = await Promise.all([
            listarBoletasAdmin({ page: 0, size: 1, signal }),
            listarBoletasAdmin({ estado: ESTADO_PENDIENTE, page: 0, size: 1, signal })
        ]);

        return {
            total: adaptarPagina(total).totalElementos,
            pendientes: adaptarPagina(pendientes).totalElementos
        };
    } catch (errorVentas) {
        if (errorVentas.name === "AbortError") throw errorVentas;
        return null;
    }
}

function useAdminInicioApi() {
    const [estadisticas, setEstadisticas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controlador = new AbortController();

        async function cargarResumen() {
            try {
                const [productos, criticos, usuarios, ventas] = await Promise.all([
                    listarProductosAdmin(controlador.signal),
                    listarProductosCriticosAdmin(controlador.signal),
                    listarUsuariosAdmin(controlador.signal),
                    cargarResumenVentas(controlador.signal)
                ]);

                setEstadisticas([
                    {
                        titulo: "Productos",
                        cantidad: productos.length,
                        descripcion: "Registros obtenidos del catálogo backend.",
                        icono: "caja",
                        color: "primary",
                        ruta: "/admin/productos"
                    },
                    {
                        titulo: "Productos críticos",
                        cantidad: criticos.length,
                        descripcion: "Productos con variantes que requieren reposición.",
                        icono: "alerta",
                        color: "danger",
                        ruta: "/admin/productos-criticos"
                    },
                    {
                        titulo: "Usuarios",
                        cantidad: usuarios.length,
                        descripcion: "Cuentas obtenidas del servicio de autenticación.",
                        icono: "usuarios",
                        color: "info",
                        ruta: "/admin/usuarios"
                    },
                    {
                        titulo: "Órdenes",
                        cantidad: ventas ? ventas.total : "—",
                        descripcion: ventas
                            ? `${ventas.pendientes} pendiente(s) de pago.`
                            : "No se pudo consultar el servicio de ventas.",
                        icono: "recibo",
                        color: "secondary",
                        ruta: "/admin/boletas"
                    }
                ]);
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el resumen.");
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargarResumen();
        return () => controlador.abort();
    }, []);

    return { estadisticas, accesos: ACCESOS, cargando, error };
}

export default useAdminInicioApi;
