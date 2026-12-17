import { useState } from "react";

import NavbarTienda from "../../components/tienda/NavbarTienda";
import FooterTienda from "../../components/tienda/FooterTienda";
import Icono from "../../components/Iconos";
import EditorTiptap from "../../components/EditorTipTap";
import { enviarMensajeContacto } from "../../services/contactoApi";
import { limpiarSoloTexto, limpiarTelefono } from "../../assets/js/entradaNumerica";

import { enfocarPrimerError, propsError, sugerirCorreos } from "../../assets/js/tienda/ayudasFormulario";
import "../../assets/styles/Contacto.css";

const soloLetras = /^\p{L}[\p{L}\p{M} '’-]*$/u;
const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Obtener texto plano para validar el mensaje
function obtenerTextoPlano(html) {
    return new DOMParser()
        .parseFromString(html, "text/html")
        .body.textContent.replace(/\s+/g, " ").trim();
}

function validarFormulario(datos) {
    const errores = {};

    if (!datos.nombre.trim()) {
        errores.nombre = "El nombre es obligatorio.";
    } else if (!soloLetras.test(datos.nombre.trim())) {
        errores.nombre = "El nombre solo puede contener letras.";
    }

    if (!datos.apellido.trim()) {
        errores.apellido = "El apellido es obligatorio.";
    } else if (!soloLetras.test(datos.apellido.trim())) {
        errores.apellido = "El apellido solo puede contener letras.";
    }

    if (!formatoCorreo.test(datos.correo.trim())) {
        errores.correo = "Ingresa un correo válido.";
    }

    if (!datos.telefono.trim()) {
        errores.telefono = "El teléfono es obligatorio.";
    } else if (!/^[+0-9() .-]{7,20}$/.test(datos.telefono.trim())) {
        errores.telefono = "Usa entre 7 y 20 caracteres: números y + ( ) . -";
    }

    const mensajePlano = obtenerTextoPlano(datos.mensaje);

    if (mensajePlano.length < 10) {
        errores.mensaje = "El mensaje debe tener al menos 10 caracteres.";
    }

    return errores;
}

const SIN_ENVIO = { texto: "", exito: false };

// Valores de autocompletar del navegador para cada campo.
const AUTOCOMPLETAR = {
    nombre: "given-name",
    apellido: "family-name",
    correo: "email",
    telefono: "tel"
};

const formularioVacio = {
    nombre: "",
    apellido: "",
    correo: "",
    telefono: "",
    mensaje: ""
};

function Contacto() {

    const [datos, setDatos] = useState(formularioVacio);
    const [errores, setErrores] = useState({});
    const [envio, setEnvio] = useState(SIN_ENVIO);
    const [enviando, setEnviando] = useState(false);

    function manejarCambio(evento) {
        const { name } = evento.target;
        const limpiadores = {
            telefono: limpiarTelefono,
            nombre: limpiarSoloTexto,
            apellido: limpiarSoloTexto
        };
        const limpiar = limpiadores[name];
        const value = limpiar
            ? limpiar(evento.target.value)
            : evento.target.value;

        setDatos(actual => ({
            ...actual,
            [name]: value
        }));

        setErrores(actual => ({
            ...actual,
            [name]: ""
        }));

        setEnvio(SIN_ENVIO);
    }

    function manejarCambioMensaje(contenido) {
        setDatos(actual => ({
            ...actual,
            mensaje: contenido
        }));

        setErrores(actual => ({
            ...actual,
            mensaje: ""
        }));

        setEnvio(SIN_ENVIO);
    }

    async function manejarEnvio(evento) {
        evento.preventDefault();

        const nuevosErrores = validarFormulario(datos);

        setErrores(nuevosErrores);

        if (Object.keys(nuevosErrores).length > 0) {
            enfocarPrimerError(evento.currentTarget, nuevosErrores);
            return;
        }

        const mensaje = obtenerTextoPlano(datos.mensaje);
        setEnviando(true);
        setEnvio(SIN_ENVIO);

        try {
            const respuesta = await enviarMensajeContacto({
                ...datos,
                telefono: datos.telefono.trim(),
                correo: datos.correo.trim().toLowerCase(),
                mensaje,
            });

            // Solo se confirma el envío si el servidor respondió 202 Accepted.
            if (respuesta.aceptado) {
                setEnvio({
                    exito: true,
                    texto: respuesta.id
                        ? `Mensaje recibido (referencia ${respuesta.id}). Te responderemos a tu correo.`
                        : "Mensaje recibido. Te responderemos a tu correo."
                });
                setDatos(formularioVacio);
            } else {
                setEnvio({
                    exito: false,
                    texto: "No pudimos confirmar la recepción de tu mensaje. Inténtalo nuevamente."
                });
            }
        } catch (error) {
            setEnvio({
                exito: false,
                texto: error.message || "No se pudo enviar el mensaje. Inténtalo nuevamente."
            });
        } finally {
            setEnviando(false);
        }
    }

    function campo(nombre, etiqueta, tipo = "text") {
        return (
            <div className="col-md-6">

                <label
                    htmlFor={`contacto-${nombre}`}
                    className="form-label"
                >
                    {etiqueta}
                </label>

                <input
                    id={`contacto-${nombre}`}
                    name={nombre}
                    type={tipo}
                    className={`form-control${
                        errores[nombre] ? " is-invalid" : ""
                    }`}
                    value={datos[nombre]}
                    onChange={manejarCambio}
                    autoComplete={AUTOCOMPLETAR[nombre]}
                    list={nombre === "correo" ? "sugerencias-correo" : undefined}
                    required
                    {...propsError(`contacto-${nombre}`, errores[nombre])}
                />

                {nombre === "correo" && (
                    <datalist id="sugerencias-correo">
                        {sugerirCorreos(datos.correo).map(sugerencia => (
                            <option key={sugerencia} value={sugerencia} />
                        ))}
                    </datalist>
                )}

                {errores[nombre] && (
                    <p id={`contacto-${nombre}-error`} className="mensaje-error">
                        {errores[nombre]}
                    </p>
                )}

            </div>
        );
    }

    return (
        <div className="pagina-tienda pagina-contacto">

            <NavbarTienda />

            <main>

                <section className="portada-pagina">
                    <div className="container">

                        <span className="etiqueta">
                            Contacto
                        </span>

                        <h1>
                            ¿Necesitas ayuda con tu pedido?
                        </h1>

                        <p>
                            Escríbenos tus dudas sobre tallas, medidas,
                            productos o despachos.
                        </p>

                    </div>
                </section>

                <section className="container seccion-pagina">

                    <div className="row g-4">

                        <div className="col-lg-4">

                            <aside className="contacto-info">

                                <h2>Información</h2>

                                <div className="contacto-dato">

                                    <Icono nombre="mensaje" tamano={22} />

                                    <div>
                                        <strong>Correo</strong>
                                        <span>contacto@tupolera.cl</span>
                                    </div>

                                </div>

                                <div className="contacto-dato">

                                    <Icono nombre="telefono" tamano={22} />

                                    <div>
                                        <strong>Teléfono</strong>
                                        <span>+56 2 0000 0000</span>
                                    </div>

                                </div>

                                <div className="contacto-dato">

                                    <Icono nombre="tienda" tamano={22} />

                                    <div>
                                        <strong>Tienda online</strong>

                                        <span>
                                            No tenemos local abierto al público.
                                            Los pedidos salen desde nuestro centro
                                            de distribución.
                                        </span>
                                    </div>

                                </div>

                                <p className="contacto-nota">
                                    Datos de contacto de ejemplo para esta versión
                                    del proyecto.
                                </p>

                            </aside>

                        </div>

                        <div className="col-lg-8">

                            <form
                                className="contacto-formulario"
                                onSubmit={manejarEnvio}
                                noValidate
                            >

                                <h2>Envíanos un mensaje</h2>

                                {envio.texto && (
                                    <div
                                        className={`alert ${envio.exito ? "alert-success" : "alert-danger"}`}
                                        role={envio.exito ? "status" : "alert"}
                                    >
                                        {envio.texto}
                                    </div>
                                )}

                                <div className="row g-3">

                                    {campo("nombre", "Nombre")}

                                    {campo("apellido", "Apellido")}

                                    {campo(
                                        "correo",
                                        "Correo electrónico",
                                        "email"
                                    )}

                                    {campo(
                                        "telefono",
                                        "Teléfono",
                                        "tel"
                                    )}

                                    <div className="col-12">

                                        <p className="form-label" id="etiqueta-mensaje">
                                            ¿En qué te podemos ayudar?
                                        </p>

                                        <EditorTiptap
                                            etiquetaId="etiqueta-mensaje"
                                            contenido={datos.mensaje}
                                            onChange={manejarCambioMensaje}
                                        />

                                        {errores.mensaje && (
                                            <p id="contacto-mensaje-error" className="mensaje-error" role="alert">
                                                {errores.mensaje}
                                            </p>
                                        )}

                                    </div>

                                    <div className="col-12">

                                        <button
                                            type="submit"
                                            className="btn btn-tienda"
                                            disabled={enviando}
                                        >
                                            {enviando ? "Enviando..." : "Enviar mensaje"}
                                        </button>

                                    </div>

                                </div>

                            </form>

                        </div>

                    </div>

                </section>

            </main>

            <FooterTienda />

        </div>
    );
}

export default Contacto;

