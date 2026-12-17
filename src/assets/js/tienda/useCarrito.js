
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerStockTalla } from "./catalogo";
import {
    cargarDestinoDespacho,
    guardarDestinoDespacho,
    esDestinoDespachoValido
} from "./despacho";
import { cotizarDespacho } from "../../../services/despachoApi";
import { obtenerProductoApi } from "../../../services/catalogoApi";
import { useAuth } from "../../../auth/useAuth";
import { crearOrden } from "../../../services/ventasApi";
import { notificarCambioCarrito } from "./resumenCarrito";

// Leer el carrito guardado.
function cargarCarritoGuardado() {
    try {
        const carritoGuardado = JSON.parse(
            localStorage.getItem("carrito") || "[]"
        );

        return Array.isArray(carritoGuardado)
            ? carritoGuardado
            : [];
    } catch (error) {
        console.error("Error al cargar el carrito:", error);
        return [];
    }
}

function formatearPrecio(precio) {
    return "$" + Number(precio || 0).toLocaleString("es-CL");
}

function obtenerPrecioFinal(producto) {
    const precio = Number(producto.precio) || 0;

    const descuento = Math.min(
        100,
        Math.max(0, Number(producto.descuento) || 0)
    );

    return Math.round(precio - (precio * descuento / 100));
}

function useCarrito() {
    const navigate = useNavigate();
    const { usuario } = useAuth();
    const [carrito, setCarrito] = useState(() =>
        cargarCarritoGuardado()
    );
    const [mensaje, setMensaje] = useState("");
    const [tipoMensaje, setTipoMensaje] = useState("");
    const [cargando] = useState(false);
    const [verificandoStock, setVerificandoStock] = useState(false);
    const [creandoOrden, setCreandoOrden] = useState(false);
    const intentoOrden = useRef({ fingerprint: "", clave: "" });

    // Dirección elegida y cotización devuelta por el backend.
    const [destino, setDestino] = useState(null);
    const [calculoDespacho, setCalculoDespacho] = useState(null);
    const [calculandoDespacho, setCalculandoDespacho] = useState(false);
    const [errorDespacho, setErrorDespacho] = useState("");

    // Guardar los cambios realizados en el carrito.
    function guardarCarrito(nuevoCarrito) {
        try {
            localStorage.setItem(
                "carrito",
                JSON.stringify(nuevoCarrito)
            );

            setCarrito(nuevoCarrito);
            notificarCambioCarrito();
            setMensaje("");
        } catch (error) {
            console.error("Error al guardar el carrito:", error);
            setMensaje(
                "No fue posible guardar los cambios del carrito."
            );
            setTipoMensaje("danger");
        }
    }

    // Aumentar la cantidad de un producto.
    async function sumarCantidad(indice) {
        if (verificandoStock) {
            return;
        }

        const item = carrito[indice];

        if (!item) {
            return;
        }

        setVerificandoStock(true);

        try {
            const producto = await obtenerProductoApi(item.id);
            const disponible = obtenerStockTalla(producto, item.talla);
            const cantidadActual = Number(item.cantidad) || 1;

            if (cantidadActual + 1 > disponible) {
                setMensaje(
                    disponible === 0
                        ? "Este producto ya no tiene stock disponible."
                        : `Solo hay ${disponible} unidad(es) disponible(s) de este producto.`
                );
                setTipoMensaje("warning");
                return;
            }

            const nuevoCarrito = carrito.map((producto, i) => {
                if (i === indice) {
                    return {
                        ...producto,
                        cantidad: cantidadActual + 1
                    };
                }

                return producto;
            });

            guardarCarrito(nuevoCarrito);
        } catch (error) {
            console.error("Error al consultar stock actual:", error);
            setMensaje("No se pudo verificar el stock actual. Inténtalo nuevamente.");
            setTipoMensaje("danger");
        } finally {
            setVerificandoStock(false);
        }
    }

    // Disminuir la cantidad sin bajar de uno.
    function restarCantidad(indice) {
        const nuevoCarrito = carrito.map((producto, i) => {
            if (i === indice) {
                return {
                    ...producto,
                    cantidad: Math.max(
                        1,
                        (Number(producto.cantidad) || 1) - 1
                    )
                };
            }

            return producto;
        });

        guardarCarrito(nuevoCarrito);
    }

    // Eliminar un producto del carrito.
    function eliminarProducto(indice) {
        const nuevoCarrito = carrito.filter(
            (_, i) => i !== indice
        );

        guardarCarrito(nuevoCarrito);
    }

    // Calcular el subtotal aplicando los descuentos.
    const subtotal = carrito.reduce((acumulado, producto) => {
        const cantidad = Math.max(
            1,
            Number(producto.cantidad) || 1
        );

        return acumulado + obtenerPrecioFinal(producto) * cantidad;
    }, 0);

    // El envío se cobra solo cuando hay productos y un destino calculado.
    const envio = carrito.length > 0 && calculoDespacho
        ? calculoDespacho.precio
        : 0;

    const total = subtotal + envio;

    async function aplicarDestino(nuevoDestino) {
        setDestino(nuevoDestino);
        setCalculoDespacho(null);
        setCalculandoDespacho(true);
        setErrorDespacho("");

        try {
            const cotizacion = await cotizarDespacho(nuevoDestino);
            setCalculoDespacho(cotizacion);

            if (!guardarDestinoDespacho(nuevoDestino)) {
                setErrorDespacho(
                    "La cotización se calculó, pero la dirección no quedó guardada en este navegador."
                );
            }
        } catch (error) {
            setErrorDespacho(error.message || "No se pudo cotizar el despacho.");
        } finally {
            setCalculandoDespacho(false);
        }
    }

    async function seleccionarDestino(nuevoDestino) {
        if (!esDestinoDespachoValido(nuevoDestino)) {
            setErrorDespacho(
                "La dirección ingresada no es válida. Revisa sus datos."
            );
            return;
        }

        await aplicarDestino(nuevoDestino);
    }

    // Eliminar la dirección y su cálculo.
    function cambiarDireccion() {
        guardarDestinoDespacho(null);
        setDestino(null);
        setCalculoDespacho(null);
        setCalculandoDespacho(false);
        setErrorDespacho("");
    }

    async function confirmarOrden() {
        if (creandoOrden || carrito.length === 0) return;

        if (!destino || !calculoDespacho || calculandoDespacho) {
            setMensaje("Selecciona una dirección y espera la cotización de despacho.");
            setTipoMensaje("warning");
            return;
        }

        const request = {
            items: carrito.map(item => ({
                productoId: Number(item.id),
                talla: item.talla || "Única",
                cantidad: Math.max(1, Number(item.cantidad) || 1),
            })),
            destino: {
                direccion: destino.direccion,
                latitud: Number(destino.latitud),
                longitud: Number(destino.longitud),
            },
        };
        const fingerprint = JSON.stringify(request);

        if (intentoOrden.current.fingerprint !== fingerprint) {
            intentoOrden.current = {
                fingerprint,
                clave: crypto.randomUUID(),
            };
        }

        setCreandoOrden(true);
        setMensaje("");

        try {
            const orden = await crearOrden({
                claveIdempotencia: intentoOrden.current.clave,
                ...request,
            });
            // La orden ya existe: el próximo pedido necesita una clave nueva.
            intentoOrden.current = { fingerprint: "", clave: "" };
            localStorage.setItem("carrito", JSON.stringify([]));
            setCarrito([]);
            notificarCambioCarrito();
            setTipoMensaje("success");
            setMensaje(`Orden ${orden.numero} creada y pendiente de pago.`);
            navigate(`/usuario/compras/${orden.id}`, { state: { orden } });
        } catch (error) {
            setTipoMensaje(error.status === 409 ? "warning" : "danger");
            setMensaje(error.message || "No se pudo crear la orden. Puedes reintentar sin duplicarla.");
        } finally {
            setCreandoOrden(false);
        }
    }

    useEffect(() => {
        const destinoGuardado = cargarDestinoDespacho();

        if (!destinoGuardado) {
            return undefined;
        }

        let activo = true;
        queueMicrotask(() => {
            if (activo) aplicarDestino(destinoGuardado);
        });

        return () => {
            activo = false;
        };
    }, []);

    return {
        usuario,
        carrito,
        mensaje,
        tipoMensaje,
        cargando,
        verificandoStock,
        creandoOrden,
        subtotal,
        envio,
        total,
        formatearPrecio,
        obtenerPrecioFinal,
        destino,
        calculoDespacho,
        calculandoDespacho,
        errorDespacho,
        seleccionarDestino,
        cambiarDireccion,
        confirmarOrden,
        sumarCantidad,
        restarCantidad,
        eliminarProducto
    };
}

export default useCarrito;
