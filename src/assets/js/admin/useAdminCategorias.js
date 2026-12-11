
import { useEffect, useState } from "react";
import {
    crearIdentificador,
    crearSlug,
    leerImagenComoDataUrl,
    normalizarCategoria
} from "../tienda/catalogo";
import { images } from "../../../data/imagenes";
import {
    actualizarCategoriaAdmin,
    crearCategoriaAdmin,
    eliminarCategoriaAdmin,
    listarCategoriasAdmin
} from "../../../services/adminCatalogoApi";

let contadorClaves = 0;

function nuevaClave() {
    contadorClaves += 1;
    return `fila-${contadorClaves}`;
}

function crearFormularioVacio() {
    return {
        nombre: "",
        descripcion: "",
        imagen: "",
        activa: true,
        tallas: [],
        atributos: [],
        medidas: []
    };
}

// Convierte una categoría guardada en datos editables del formulario.
function crearFormulario(categoria) {
    return {
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
        imagen: categoria.imagen,
        activa: categoria.activa !== false,
        tallas: [...categoria.tallas],
        atributos: categoria.atributos.map(atributo => ({
            ...atributo,
            clave: nuevaClave(),
            opcionesTexto: atributo.opciones.join(", ")
        })),
        medidas: categoria.medidas.map(medida => ({
            ...medida,
            clave: nuevaClave()
        }))
    };
}

// Genera un id único dentro de la categoría a partir del nombre.
function generarIdUnico(nombre, usados, respaldo) {
    const base = crearIdentificador(nombre) || respaldo;
    let id = base;
    let numero = 2;

    while (usados.has(id)) {
        id = `${base}_${numero}`;
        numero += 1;
    }

    usados.add(id);
    return id;
}

function useAdminCategorias() {
    const [categorias, setCategorias] = useState([]);
    const [formulario, setFormulario] = useState(crearFormularioVacio);
    const [editandoId, setEditandoId] = useState(null);
    const [nuevaTalla, setNuevaTalla] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        const controlador = new AbortController();

        listarCategoriasAdmin(controlador.signal).then(datos => {
            if (!Array.isArray(datos)) {
                throw new Error("El servidor devolvió categorías inválidas.");
            }
            setCategorias(datos.map(normalizarCategoria));
        }).catch(errorCarga => {
            if (errorCarga.name !== "AbortError") {
                setMensaje(errorCarga.message || "No se pudieron cargar las categorías.");
            }
        }).finally(() => {
            if (!controlador.signal.aborted) setCargando(false);
        });

        return () => controlador.abort();
    }, []);

    function actualizarFormulario(campo, valor) {
        setFormulario(actual => ({
            ...actual,
            [campo]: valor
        }));
    }

    /* ---------------- Imagen ---------------- */

    async function subirImagen(evento) {
        const archivo = evento.target.files[0];

        if (!archivo) {
            return;
        }

        try {
            const imagen = await leerImagenComoDataUrl(archivo, 900);
            actualizarFormulario("imagen", imagen);
            setMensaje("");
        } catch (error) {
            setMensaje(error.message);
        }

        evento.target.value = "";
    }

    /* ---------------- Tallas ---------------- */

    function agregarTalla(evento) {
        evento.preventDefault();

        // Permite escribir varias tallas separadas por coma.
        const nuevas = nuevaTalla
            .split(",")
            .map(talla => talla.trim())
            .filter(Boolean);

        if (nuevas.length === 0) {
            setMensaje("Escribe una talla, por ejemplo: M, 40 o 35-38.");
            return;
        }

        setFormulario(actual => ({
            ...actual,
            tallas: [...new Set([...actual.tallas, ...nuevas])]
        }));

        setNuevaTalla("");
        setMensaje("");
    }

    function eliminarTalla(talla) {
        setFormulario(actual => ({
            ...actual,
            tallas: actual.tallas.filter(item => item !== talla)
        }));
    }

    /* ---------------- Atributos ---------------- */

    function agregarAtributo() {
        setFormulario(actual => ({
            ...actual,
            atributos: [
                ...actual.atributos,
                {
                    clave: nuevaClave(),
                    id: "",
                    nombre: "",
                    tipo: "texto",
                    opciones: [],
                    opcionesTexto: "",
                    obligatorio: false
                }
            ]
        }));
    }

    function actualizarAtributo(clave, campo, valor) {
        setFormulario(actual => ({
            ...actual,
            atributos: actual.atributos.map(atributo =>
                atributo.clave === clave
                    ? { ...atributo, [campo]: valor }
                    : atributo
            )
        }));
    }

    function eliminarAtributo(clave) {
        setFormulario(actual => ({
            ...actual,
            atributos: actual.atributos.filter(
                atributo => atributo.clave !== clave
            )
        }));
    }

    /* ---------------- Medidas ---------------- */

    function agregarMedida() {
        setFormulario(actual => ({
            ...actual,
            medidas: [
                ...actual.medidas,
                {
                    clave: nuevaClave(),
                    id: "",
                    nombre: "",
                    unidad: "cm",
                    solicitarCliente: false,
                    registrarProducto: true
                }
            ]
        }));
    }

    function actualizarMedida(clave, campo, valor) {
        setFormulario(actual => ({
            ...actual,
            medidas: actual.medidas.map(medida =>
                medida.clave === clave
                    ? { ...medida, [campo]: valor }
                    : medida
            )
        }));
    }

    function eliminarMedida(clave) {
        setFormulario(actual => ({
            ...actual,
            medidas: actual.medidas.filter(medida => medida.clave !== clave)
        }));
    }

    /* ---------------- Categorías ---------------- */

    // Valida la configuración y devuelve los atributos y medidas limpios.
    function prepararConfiguracion() {
        const idsAtributos = new Set(
            formulario.atributos.map(atributo => atributo.id).filter(Boolean)
        );

        const atributos = [];

        for (const atributo of formulario.atributos) {
            const nombre = atributo.nombre.trim();

            if (!nombre) {
                return { error: "Todos los atributos deben tener un nombre." };
            }

            const opciones = [
                ...new Set(
                    atributo.opcionesTexto
                        .split(",")
                        .map(opcion => opcion.trim())
                        .filter(Boolean)
                )
            ];

            if (atributo.tipo === "seleccion" && opciones.length < 2) {
                return {
                    error: `El atributo "${nombre}" necesita al menos dos opciones separadas por coma.`
                };
            }

            atributos.push({
                id: atributo.id || generarIdUnico(nombre, idsAtributos, "atributo"),
                nombre,
                tipo: atributo.tipo,
                opciones: atributo.tipo === "seleccion" ? opciones : [],
                obligatorio: atributo.obligatorio
            });
        }

        const idsMedidas = new Set(
            formulario.medidas.map(medida => medida.id).filter(Boolean)
        );

        const medidas = [];

        for (const medida of formulario.medidas) {
            const nombre = medida.nombre.trim();

            if (!nombre) {
                return { error: "Todas las medidas deben tener un nombre." };
            }

            if (!medida.solicitarCliente && !medida.registrarProducto) {
                return {
                    error: `La medida "${nombre}" debe solicitarse al cliente o registrarse en el producto.`
                };
            }

            medidas.push({
                id: medida.id || generarIdUnico(nombre, idsMedidas, "medida"),
                nombre,
                unidad: medida.unidad.trim() || "cm",
                solicitarCliente: medida.solicitarCliente,
                registrarProducto: medida.registrarProducto
            });
        }

        const nombresAtributos = atributos.map(a => crearSlug(a.nombre));
        const nombresMedidas = medidas.map(m => crearSlug(m.nombre));

        if (new Set(nombresAtributos).size !== nombresAtributos.length) {
            return { error: "No puede haber dos atributos con el mismo nombre." };
        }

        if (new Set(nombresMedidas).size !== nombresMedidas.length) {
            return { error: "No puede haber dos medidas con el mismo nombre." };
        }

        return { atributos, medidas };
    }

    function cancelarEdicion() {
        setEditandoId(null);
        setFormulario(crearFormularioVacio());
        setNuevaTalla("");
    }

    async function guardarCategoria(evento) {
        evento.preventDefault();

        const nombre = formulario.nombre.trim();
        const descripcion = formulario.descripcion.trim();
        const imagen = formulario.imagen;

        if (!nombre || !descripcion || !imagen) {
            setMensaje(
                "Debes ingresar el nombre, la descripción y seleccionar una imagen."
            );
            return;
        }

        const imagenValida =
            imagen.startsWith("data:image/") || Object.hasOwn(images, imagen);

        if (!imagenValida) {
            setMensaje("Selecciona una imagen válida.");
            return;
        }

        if (formulario.tallas.length === 0) {
            setMensaje(
                "Agrega al menos una talla (usa \"Única\" si la prenda no tiene tallas)."
            );
            return;
        }

        const slug = crearSlug(nombre);

        const duplicada = categorias.some(
            categoria =>
                categoria.id !== editandoId &&
                crearSlug(categoria.nombre) === slug
        );

        if (duplicada) {
            setMensaje("Ya existe una categoría con ese nombre.");
            return;
        }

        const configuracion = prepararConfiguracion();

        if (configuracion.error) {
            setMensaje(configuracion.error);
            return;
        }

        const datos = {
            nombre,
            descripcion,
            imagen,
            tallas: formulario.tallas,
            atributos: configuracion.atributos,
            medidas: configuracion.medidas
        };

        setGuardando(true);

        try {
            const request = {
                ...datos,
                activa: Boolean(formulario.activa)
            };

            if (editandoId !== null) {
                const actualizada = normalizarCategoria(
                    await actualizarCategoriaAdmin(editandoId, request)
                );
                setCategorias(actuales => actuales.map(categoria =>
                    String(categoria.id) === String(editandoId)
                        ? actualizada
                        : categoria
                ));
                setMensaje("Categoría modificada correctamente.");
            } else {
                const creada = normalizarCategoria(
                    await crearCategoriaAdmin(request)
                );
                setCategorias(actuales => [...actuales, creada]);
                setMensaje("Categoría agregada correctamente.");
            }

            cancelarEdicion();
        } catch (errorGuardar) {
            setMensaje(errorGuardar.message || "No se pudo guardar la categoría.");
        } finally {
            setGuardando(false);
        }
    }

    function comenzarEdicion(categoria) {
        setEditandoId(categoria.id);
        setFormulario(crearFormulario(categoria));
        setMensaje("");
    }

    async function eliminarCategoria(id) {
        const categoria = categorias.find(item => item.id === id);

        if (!categoria) {
            return;
        }

        setGuardando(true);
        try {
            await eliminarCategoriaAdmin(id);
            setCategorias(actuales => actuales.filter(
                item => String(item.id) !== String(id)
            ));
            if (String(editandoId) === String(id)) cancelarEdicion();
            setMensaje("Categoría eliminada o desactivada correctamente.");
        } catch (errorEliminar) {
            setMensaje(errorEliminar.message || "No se pudo eliminar la categoría.");
        } finally {
            setGuardando(false);
        }
    }

    return {
        categorias,
        cargando,
        guardando,
        formulario,
        actualizarFormulario,
        subirImagen,
        nuevaTalla,
        setNuevaTalla,
        agregarTalla,
        eliminarTalla,
        agregarAtributo,
        actualizarAtributo,
        eliminarAtributo,
        agregarMedida,
        actualizarMedida,
        eliminarMedida,
        editandoId,
        mensaje,
        guardarCategoria,
        comenzarEdicion,
        cancelarEdicion,
        eliminarCategoria
    };
}

export default useAdminCategorias;
