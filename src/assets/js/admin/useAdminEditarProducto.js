
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    leerImagenComoDataUrl,
    listarTallas,
    obtenerCategoria,
    migrarProducto,
    normalizarCategoria
} from "../tienda/catalogo";
import {
    actualizarProductoAdmin,
    crearProductoAdmin,
    listarCategoriasAdmin,
    obtenerProductoAdmin
} from "../../../services/adminCatalogoApi";

// Valor inicial de un atributo según su tipo de dato.
function valorInicialAtributo(atributo) {
    return atributo.tipo === "booleano" ? false : "";
}

// Datos que se editan en el formulario (todo como texto para los inputs).
function crearFormulario(producto) {
    if (!producto) {
        return {
            codigo: "",
            nombre: "",
            activo: true,
            categoriaId: "",
            precio: "",
            color: "",
            descuento: 0,
            tallas: {},
            atributos: {},
            imagen: "",
            descripcion: ""
        };
    }

    const tallas = {};

    Object.entries(producto.tallas ?? {}).forEach(([talla, variante]) => {
        const medidas = {};

        Object.entries(variante.medidas ?? {}).forEach(([id, valor]) => {
            medidas[id] = String(valor);
        });

        tallas[talla] = {
            stock: String(variante.stock ?? 0),
            medidas
        };
    });

    return {
        codigo: producto.codigo || "",
        nombre: producto.nombre || "",
        activo: producto.activo !== false,
        categoriaId: producto.categoriaId !== null && producto.categoriaId !== undefined
            ? String(producto.categoriaId)
            : "",
        precio: producto.precio ?? "",
        color: producto.color || "",
        descuento: producto.descuento ?? 0,
        tallas,
        atributos: { ...(producto.atributos ?? {}) },
        imagen: producto.imagen || "",
        descripcion: producto.descripcion || ""
    };
}

function useAdminEditarProducto() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [categorias, setCategorias] = useState([]);
    const [producto, setProducto] = useState(null);
    const [formulario, setFormulario] = useState(() => crearFormulario(null));
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        const controlador = new AbortController();

        async function cargarDatos() {
            setCargando(true);
            setError("");

            try {
                const categoriasApi = await listarCategoriasAdmin(controlador.signal);
                const categoriasNormalizadas = categoriasApi.map(normalizarCategoria);
                setCategorias(categoriasNormalizadas);

                if (id) {
                    const productoApi = await obtenerProductoAdmin(id, controlador.signal);
                    const productoNormalizado = migrarProducto(
                        productoApi,
                        categoriasNormalizadas
                    );
                    setProducto(productoNormalizado);
                    setFormulario(crearFormulario(productoNormalizado));
                } else {
                    setProducto(null);
                    setFormulario(crearFormulario(null));
                }
            } catch (errorCarga) {
                if (errorCarga.name !== "AbortError") {
                    setError(errorCarga.message || "No se pudo cargar el formulario.");
                    setProducto(null);
                }
            } finally {
                if (!controlador.signal.aborted) setCargando(false);
            }
        }

        cargarDatos();
        return () => controlador.abort();
    }, [id]);

    // Configuración de la categoría elegida: de aquí salen los campos.
    const categoria = obtenerCategoria(categorias, formulario.categoriaId);

    // Tallas que se pueden elegir: las de la categoría y las que el
    // producto ya tenía, para no perder datos si la categoría cambió.
    const tallasDisponibles = categoria
        ? listarTallas(
            {
                tallas: Object.fromEntries(
                    [...new Set([
                        ...categoria.tallas,
                        ...Object.keys(formulario.tallas)
                    ])].map(talla => [talla, true])
                )
            },
            categoria
        )
        : [];

    const tallaUnica = categoria?.tallas.length === 1;

    function actualizarCampo(evento) {
        const { name, value, type, checked } = evento.target;

        setFormulario(actual => ({
            ...actual,
            [name]: type === "checkbox" ? checked : value
        }));
    }

    function actualizarCategoria(evento) {
        const nuevaCategoria = obtenerCategoria(categorias, evento.target.value);

        setFormulario(actual => {
            if (actual.categoriaId === evento.target.value) {
                return actual;
            }

            // Al cambiar de categoría se generan los campos de la nueva.
            const atributos = {};

            (nuevaCategoria?.atributos ?? []).forEach(atributo => {
                atributos[atributo.id] = valorInicialAtributo(atributo);
            });

            const tallas = {};

            // Las categorías con una sola talla (por ejemplo, "Única")
            // la seleccionan automáticamente.
            if (nuevaCategoria?.tallas.length === 1) {
                tallas[nuevaCategoria.tallas[0]] = { stock: "0", medidas: {} };
            }

            return {
                ...actual,
                categoriaId: evento.target.value,
                atributos,
                tallas
            };
        });
    }

    function actualizarAtributo(atributoId, valor) {
        setFormulario(actual => ({
            ...actual,
            atributos: {
                ...actual.atributos,
                [atributoId]: valor
            }
        }));
    }

    function alternarTalla(talla) {
        setFormulario(actual => {
            const tallas = { ...actual.tallas };

            if (tallas[talla]) {
                delete tallas[talla];
            } else {
                tallas[talla] = { stock: "0", medidas: {} };
            }

            return { ...actual, tallas };
        });
    }

    function actualizarStock(talla, valor) {
        setFormulario(actual => ({
            ...actual,
            tallas: {
                ...actual.tallas,
                [talla]: { ...actual.tallas[talla], stock: valor }
            }
        }));
    }

    function actualizarMedida(talla, medidaId, valor) {
        setFormulario(actual => ({
            ...actual,
            tallas: {
                ...actual.tallas,
                [talla]: {
                    ...actual.tallas[talla],
                    medidas: {
                        ...actual.tallas[talla].medidas,
                        [medidaId]: valor
                    }
                }
            }
        }));
    }

    async function subirImagen(evento) {
        const archivo = evento.target.files[0];

        if (!archivo) {
            return;
        }

        try {
            const imagen = await leerImagenComoDataUrl(archivo, 1000);

            setError("");
            setFormulario(actual => ({ ...actual, imagen }));
        } catch (errorImagen) {
            setError(errorImagen.message);
        }

        evento.target.value = "";
    }

    // Revisa el formulario según la configuración de la categoría.
    // Devuelve un mensaje de error o los datos listos para guardar.
    function validarFormulario() {
        const codigo = formulario.codigo.trim();

        if (codigo.length < 3 || codigo.length > 30) {
            return { error: "El código debe tener entre 3 y 30 caracteres." };
        }

        const precioIngresado = String(formulario.precio).trim();
        const precio = Number(precioIngresado);

        if (precioIngresado === "" || !Number.isFinite(precio) || precio <= 0) {
            return { error: "El precio debe ser un número válido mayor que $0." };
        }

        const descuento = Number(formulario.descuento);

        if (!Number.isFinite(descuento) || descuento < 0 || descuento > 100) {
            return { error: "El descuento debe estar entre 0 y 100." };
        }

        if (!categoria) {
            return { error: "Selecciona una categoría." };
        }

        // Atributos particulares de la categoría.
        const atributos = {};

        for (const atributo of categoria.atributos) {
            const valor = formulario.atributos[atributo.id];

            if (atributo.tipo === "booleano") {
                atributos[atributo.id] = Boolean(valor);
                continue;
            }

            const texto = String(valor ?? "").trim();

            if (texto === "") {
                if (atributo.obligatorio) {
                    return { error: `Completa el atributo "${atributo.nombre}".` };
                }

                continue;
            }

            if (atributo.tipo === "numero") {
                if (!Number.isFinite(Number(texto))) {
                    return { error: `"${atributo.nombre}" debe ser un número.` };
                }

                if (Number(texto) < 0) {
                    return { error: `"${atributo.nombre}" no puede ser negativo.` };
                }

                atributos[atributo.id] = Number(texto);
            } else if (
                atributo.tipo === "seleccion" &&
                !atributo.opciones.includes(texto)
            ) {
                return { error: `Elige una opción válida para "${atributo.nombre}".` };
            } else {
                atributos[atributo.id] = texto;
            }
        }

        // Tallas, stock y medidas por talla.
        const nombresTallas = Object.keys(formulario.tallas);

        if (nombresTallas.length === 0) {
            return { error: "Debes seleccionar al menos una talla para este producto." };
        }

        const tallas = {};

        for (const talla of nombresTallas) {
            const datos = formulario.tallas[talla];
            const stock = Number(datos.stock);

            if (
                String(datos.stock).trim() === "" ||
                !Number.isInteger(stock) ||
                stock < 0
            ) {
                return {
                    error: `El stock de la talla ${talla} debe ser un número entero de 0 o más.`
                };
            }

            const medidas = {};

            for (const medida of categoria.medidas) {
                if (!medida.registrarProducto) {
                    continue;
                }

                const texto = String(datos.medidas[medida.id] ?? "").trim();
                const valor = Number(texto);

                if (texto === "" || !Number.isFinite(valor) || valor <= 0) {
                    return {
                        error: `Ingresa "${medida.nombre}" (${medida.unidad}) para la talla ${talla}.`
                    };
                }

                medidas[medida.id] = valor;
            }

            tallas[talla] = { stock, medidas };
        }

        if (!formulario.imagen) {
            return { error: "Selecciona una imagen o sube una desde tu dispositivo." };
        }

        return { precio, descuento, atributos, tallas };
    }

    async function guardarProductoFormulario(evento) {
        evento.preventDefault();
        setError("");

        if (id && !producto) {
            setError("No se encontró el producto que intentas editar.");
            return;
        }

        const resultado = validarFormulario();

        if (resultado.error) {
            setError(resultado.error);
            return;
        }

        const productoActualizado = {
            codigo: formulario.codigo.trim(),
            nombre: formulario.nombre.trim(),
            categoriaId: Number(categoria.id),
            precio: resultado.precio,
            stockCritico: producto?.stockCritico ?? 5,
            activo: Boolean(formulario.activo),
            color: formulario.color,
            descuento: resultado.descuento,
            tallas: resultado.tallas,
            atributos: resultado.atributos,
            descripcion: formulario.descripcion.trim(),
            imagen: formulario.imagen
        };

        setGuardando(true);

        try {
            if (producto) {
                await actualizarProductoAdmin(producto.id, productoActualizado);
            } else {
                await crearProductoAdmin(productoActualizado);
            }

            navigate("/admin/productos");
        } catch (errorGuardar) {
            setError(errorGuardar.message || "No se pudo guardar el producto.");
        } finally {
            setGuardando(false);
        }
    }

    return {
        id,
        producto,
        categorias,
        cargando,
        guardando,
        categoria,
        tallasDisponibles,
        tallaUnica,
        formulario,
        error,
        actualizarCampo,
        actualizarCategoria,
        actualizarAtributo,
        alternarTalla,
        actualizarStock,
        actualizarMedida,
        subirImagen,
        guardarProducto: guardarProductoFormulario
    };
}

export default useAdminEditarProducto;
