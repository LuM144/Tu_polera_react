import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { listarComunas, listarRegiones } from "../../../services/regionesService";
import {
    actualizarUsuarioAdmin,
    crearUsuarioAdmin,
    obtenerUsuarioAdmin
} from "../../../services/adminUsuariosApi";
import { validarCorreo, validarRutChileno } from "../tienda/validacionesAuth";
import { esSoloTexto, limpiarRut, limpiarSoloTexto } from "../entradaNumerica";

function crearFormulario(usuario = null) {
    return {
        nombre: usuario?.nombre || "",
        apellidos: usuario?.apellidos || "",
        correo: usuario?.correo || "",
        rut: usuario?.run || "",
        region: usuario?.idRegion === null || usuario?.idRegion === undefined
            ? ""
            : String(usuario.idRegion),
        comuna: usuario?.idComuna === null || usuario?.idComuna === undefined
            ? ""
            : String(usuario.idComuna),
        fechaNacimiento: usuario?.fechaNacimiento || "",
        direccion: usuario?.direccion || "",
        password: "",
        rol: String(usuario?.rol || "").toLowerCase(),
        activo: usuario?.activo ?? true,
    };
}

function normalizarRut(rut) {
    return rut.trim().replace(/[.\-\s]/g, "").toUpperCase();
}

function useAdminEditarUsuarioApi() {
    const { id } = useParams();
    const navigate = useNavigate();
    const esEdicion = Boolean(id);
    const [usuarioExistente, setUsuarioExistente] = useState(null);
    const [formulario, setFormulario] = useState(() => crearFormulario());
    const [regiones, setRegiones] = useState([]);
    const [comunas, setComunas] = useState([]);
    const [errores, setErrores] = useState({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        let activo = true;

        async function cargarDatos() {
            setCargando(true);
            setErrores({});

            try {
                const [regionesApi, usuarioApi] = await Promise.all([
                    listarRegiones(),
                    id ? obtenerUsuarioAdmin(id) : Promise.resolve(null),
                ]);

                if (!Array.isArray(regionesApi)) {
                    throw new Error("El servidor devolvió regiones inválidas.");
                }

                if (activo) {
                    setRegiones(regionesApi);
                    setUsuarioExistente(usuarioApi);
                    setFormulario(crearFormulario(usuarioApi));
                }
            } catch (errorCarga) {
                if (activo) {
                    setErrores({
                        general: errorCarga.message || "No se pudo cargar el usuario.",
                    });
                }
            } finally {
                if (activo) setCargando(false);
            }
        }

        cargarDatos();
        return () => {
            activo = false;
        };
    }, [id]);

    useEffect(() => {
        const regionId = formulario.region;
        if (!regionId) return undefined;

        let activo = true;
        listarComunas(regionId)
            .then(datos => {
                if (activo) setComunas(Array.isArray(datos) ? datos : []);
            })
            .catch(errorCarga => {
                if (activo) {
                    setComunas([]);
                    setErrores(actuales => ({
                        ...actuales,
                        general: errorCarga.message || "No se pudieron cargar las comunas.",
                    }));
                }
            });

        return () => {
            activo = false;
        };
    }, [formulario.region]);

    function manejarCambio(evento) {
        const { name, type, checked } = evento.target;
        const value = name === "rut"
            ? limpiarRut(evento.target.value)
            : name === "nombre" || name === "apellidos"
                ? limpiarSoloTexto(evento.target.value)
                : evento.target.value;

        if (name === "region") setComunas([]);

        setFormulario(actual => ({
            ...actual,
            [name]: type === "checkbox" ? checked : value,
            ...(name === "region" ? { comuna: "" } : {}),
        }));

        setErrores(actual => ({ ...actual, [name]: "", general: "" }));
    }

    async function guardarUsuario(evento) {
        evento.preventDefault();

        const nuevosErrores = {};
        const nombre = formulario.nombre.trim();
        const apellidos = formulario.apellidos.trim();
        const correo = formulario.correo.trim().toLowerCase();
        const rut = formulario.rut.trim();

        if (!nombre) nuevosErrores.nombre = "Ingresa el nombre.";
        else if (!esSoloTexto(nombre)) nuevosErrores.nombre = "El nombre solo puede contener letras.";
        if (apellidos && !esSoloTexto(apellidos)) nuevosErrores.apellidos = "Los apellidos solo pueden contener letras.";
        if (nombre.length > 80) nuevosErrores.nombre = "El nombre no puede superar 80 caracteres.";
        if (apellidos.length > 100) nuevosErrores.apellidos = "Los apellidos no pueden superar 100 caracteres.";
        if (!correo) nuevosErrores.correo = "Ingresa el correo.";
        else if (!validarCorreo(correo)) nuevosErrores.correo = "Ingresa un correo válido.";
        if (!rut) nuevosErrores.rut = "Ingresa el RUN.";
        else if (!validarRutChileno(rut)) nuevosErrores.rut = "El RUN no es válido.";
        if (!formulario.region) nuevosErrores.region = "Selecciona una región.";
        if (!formulario.comuna) nuevosErrores.comuna = "Selecciona una comuna.";
        else if (!comunas.some(comuna => String(comuna.id) === formulario.comuna)) {
            nuevosErrores.comuna = "Selecciona una comuna válida.";
        }
        if (!esEdicion && formulario.password.length < 6) {
            nuevosErrores.password = "La contraseña debe tener al menos 6 caracteres.";
        }
        if (esEdicion && formulario.password && formulario.password.length < 6) {
            nuevosErrores.password = "La contraseña debe tener al menos 6 caracteres.";
        }
        if (!formulario.rol) nuevosErrores.rol = "Selecciona un rol.";

        if (Object.keys(nuevosErrores).length > 0) {
            setErrores(nuevosErrores);
            return;
        }

        const datos = {
            run: normalizarRut(rut),
            nombre,
            apellidos,
            correo,
            password: formulario.password || null,
            fechaNacimiento: formulario.fechaNacimiento || null,
            direccion: formulario.direccion.trim() || null,
            idRegion: Number(formulario.region),
            idComuna: Number(formulario.comuna),
            rol: formulario.rol.toUpperCase(),
            activo: Boolean(formulario.activo),
        };

        setGuardando(true);
        setErrores({});

        try {
            if (esEdicion) await actualizarUsuarioAdmin(id, datos);
            else await crearUsuarioAdmin(datos);
            navigate("/admin/usuarios");
        } catch (errorGuardar) {
            setErrores({
                general: errorGuardar.message || "No se pudo guardar el usuario.",
            });
        } finally {
            setGuardando(false);
        }
    }

    return {
        usuarioExistente,
        esEdicion,
        formulario,
        errores,
        regiones,
        comunas,
        cargando,
        guardando,
        manejarCambio,
        guardarUsuario,
    };
}

export default useAdminEditarUsuarioApi;