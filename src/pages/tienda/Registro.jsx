import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    validarCorreo,
    validarRutChileno
} from "../../assets/js/tienda/validacionesAuth";

import { enfocarPrimerError, propsError, sugerirCorreos } from "../../assets/js/tienda/ayudasFormulario";
import useRegionesComunas from "../../assets/js/tienda/useRegionesComunas";
import { registrar } from "../../services/authService";
import { esSoloTexto, limpiarRut, limpiarSoloTexto } from "../../assets/js/entradaNumerica";

import NavbarTienda from "../../components/tienda/NavbarTienda";
import FooterTienda from "../../components/tienda/FooterTienda";

function Registro() {
    const navigate = useNavigate();

    const [formulario, setFormulario] = useState({
        nombre: "",
        correo: "",
        rut: "",
        region: "",   // id de la región (como texto, por el <select>)
        comuna: "",   // id de la comuna (como texto, por el <select>)
        password: "",
        confirmar: "",
        aceptaTerminos: false
    });

    const [errores, setErrores] = useState({});
    const [enviando, setEnviando] = useState(false);

    // Regiones y comunas desde el backend (mismo hook que el despacho).
    const { regiones, comunas, errorRegiones } = useRegionesComunas(formulario.region);

    function manejarCambio(e) {
        const { name, type, checked } = e.target;
        const value = name === "rut"
            ? limpiarRut(e.target.value)
            : name === "nombre"
                ? limpiarSoloTexto(e.target.value)
                : e.target.value;


        setFormulario((formularioAnterior) => ({
            ...formularioAnterior,
            [name]: type === "checkbox" ? checked : value,
            ...(name === "region" ? { comuna: "" } : {})
        }));

        setErrores((erroresAnteriores) => ({
            ...erroresAnteriores,
            [name]: ""
        }));
    }

    async function manejarRegistro(e) {
        e.preventDefault();

        const nuevosErrores = {};

        // Validar nombre.
        if (formulario.nombre.trim().length < 3) {
            nuevosErrores.nombre =
                "El nombre debe tener al menos 3 caracteres.";
        } else if (!esSoloTexto(formulario.nombre)) {
            nuevosErrores.nombre = "El nombre solo puede contener letras.";
        }

        // Validar correo.
        if (!formulario.correo.trim()) {
            nuevosErrores.correo = "Ingresa tu correo electrónico.";
        } else if (!validarCorreo(formulario.correo)) {
            nuevosErrores.correo = "Ingresa un correo electrónico válido.";
        }

        // Validar RUT chileno y dígito verificador.
        if (!formulario.rut.trim()) {
            nuevosErrores.rut = "Ingresa tu RUT.";
        } else if (!validarRutChileno(formulario.rut)) {
            nuevosErrores.rut = "Ingresa un RUT chileno válido.";
        }

        // Validar región.
        if (!formulario.region) {
            nuevosErrores.region = "Selecciona una región.";
        }

        // Validar comuna.
        if (!formulario.comuna) {
            nuevosErrores.comuna = "Selecciona una comuna.";
        } else if (
            !comunas.some((comuna) => String(comuna.id) === formulario.comuna)
        ) {
            nuevosErrores.comuna = "Selecciona una comuna válida.";
        }

        // Validar contraseña.
        if (formulario.password.length < 6) {
            nuevosErrores.password =
                "La contraseña debe tener al menos 6 caracteres.";
        }

        // Confirmar contraseña.
        if (!formulario.confirmar) {
            nuevosErrores.confirmar =
                "Confirma tu contraseña.";
        } else if (formulario.password !== formulario.confirmar) {
            nuevosErrores.confirmar =
                "Las contraseñas no coinciden.";
        }

        // Validar aceptación de términos.
        if (!formulario.aceptaTerminos) {
            nuevosErrores.aceptaTerminos =
                "Debes aceptar los términos y condiciones.";
        }

        setErrores(nuevosErrores);

        if (Object.keys(nuevosErrores).length > 0) {
            enfocarPrimerError(e.currentTarget, nuevosErrores);
            return;
        }

        // El backend valida el RUN, el correo duplicado y el resto de los datos.
        setEnviando(true);

        try {
            await registrar({
                run: formulario.rut.trim(),
                nombre: formulario.nombre.trim(),
                correo: formulario.correo.trim().toLowerCase(),
                password: formulario.password,
                idRegion: Number(formulario.region),
                idComuna: Number(formulario.comuna)
            });

            navigate("/login", {
                state: {
                    mensaje:
                        "Cuenta creada correctamente. Ya puedes iniciar sesión."
                }
            });
        } catch (error) {
            if (error instanceof TypeError) {
                setErrores({
                    general:
                        "No se pudo conectar con el servidor. Inténtalo nuevamente."
                });
            } else if (error.status === 409) {
                setErrores({
                    general:
                        error.message ||
                        "El correo o el RUT ya están registrados."
                });
            } else {
                setErrores({
                    general:
                        error.message ||
                        "No fue posible crear la cuenta. Inténtalo nuevamente."
                });
            }
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div className="pagina-tienda">
            <NavbarTienda />

            <main>
                <section className="container py-5">
                    <div className="encabezado-tienda text-center mb-5">
                        <span className="etiqueta">
                            Únete a nosotros
                        </span>

                        <h1 className="titulo-seccion">
                            Crear cuenta
                        </h1>

                        <p className="subtitulo-seccion">
                            Regístrate para descubrir y comprar tus
                            productos favoritos.
                        </p>
                    </div>

                    <form
                        onSubmit={manejarRegistro}
                        noValidate
                        className="formulario-auth"
                    >
                        {(errores.general || errorRegiones) && (
                            <div className="alert alert-danger" role="alert">
                                {errores.general || errorRegiones}
                            </div>
                        )}

                        <div className="mb-3">
                            <label
                                htmlFor="nombre"
                                className="form-label"
                            >
                                Nombre completo
                            </label>

                            <input
                                type="text"
                                id="nombre"
                                name="nombre"
                                {...propsError("nombre", errores.nombre)}
                                required
                                className={`form-control ${
                                    errores.nombre ? "is-invalid" : ""
                                }`}
                                placeholder="Ingresa tu nombre completo"
                                value={formulario.nombre}
                                onChange={manejarCambio}
                                autoComplete="name"
                            />

                            {errores.nombre && (
                                <div id="nombre-error" className="invalid-feedback">
                                    {errores.nombre}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="correo"
                                className="form-label"
                            >
                                Correo electrónico
                            </label>

                            <input
                                type="email"
                                id="correo"
                                name="correo"
                                list="sugerencias-correo"
                                {...propsError("correo", errores.correo)}
                                required
                                className={`form-control ${
                                    errores.correo ? "is-invalid" : ""
                                }`}
                                placeholder="ejemplo@correo.com"
                                value={formulario.correo}
                                onChange={manejarCambio}
                                autoComplete="email"
                            />

                            <datalist id="sugerencias-correo">
                                {sugerirCorreos(formulario.correo).map(sugerencia => (
                                    <option key={sugerencia} value={sugerencia} />
                                ))}
                            </datalist>

                            {errores.correo && (
                                <div id="correo-error" className="invalid-feedback">
                                    {errores.correo}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="rut"
                                className="form-label"
                            >
                                RUT
                            </label>

                            <input
                                type="text"
                                id="rut"
                                name="rut"
                                {...propsError("rut", errores.rut, "rut-ayuda")}
                                required
                                maxLength={12}
                                autoComplete="off"
                                className={`form-control ${
                                    errores.rut ? "is-invalid" : ""
                                }`}
                                placeholder="12.345.678-5"
                                value={formulario.rut}
                                onChange={manejarCambio}
                            />

                            <div id="rut-ayuda" className="form-text">
                                Se agregan los puntos y el guion automáticamente.
                            </div>

                            {errores.rut && (
                                <div id="rut-error" className="invalid-feedback">
                                    {errores.rut}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="region"
                                className="form-label"
                            >
                                Región
                            </label>

                            <select
                                id="region"
                                name="region"
                                {...propsError("region", errores.region)}
                                required
                                className={`form-select ${
                                    errores.region ? "is-invalid" : ""
                                }`}
                                value={formulario.region}
                                onChange={manejarCambio}
                                autoComplete="off"
                            >
                                <option value="">
                                    Selecciona una región
                                </option>

                                {regiones.map((region) => (
                                    <option key={region.id} value={region.id}>
                                        {region.nombre}
                                    </option>
                                ))}
                            </select>

                            {errores.region && (
                                <div id="region-error" className="invalid-feedback">
                                    {errores.region}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="comuna"
                                className="form-label"
                            >
                                Comuna
                            </label>

                            <select
                                id="comuna"
                                name="comuna"
                                {...propsError("comuna", errores.comuna)}
                                required
                                className={`form-select ${
                                    errores.comuna ? "is-invalid" : ""
                                }`}
                                value={formulario.comuna}
                                onChange={manejarCambio}
                                disabled={!formulario.region}
                            >
                                <option value="">
                                    Selecciona una comuna
                                </option>

                                {comunas.map((comuna) => (
                                    <option key={comuna.id} value={comuna.id}>
                                        {comuna.nombre}
                                    </option>
                                ))}
                            </select>

                            {errores.comuna && (
                                <div id="comuna-error" className="invalid-feedback">
                                    {errores.comuna}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="password"
                                className="form-label"
                            >
                                Contraseña
                            </label>

                            <input
                                type="password"
                                id="password"
                                name="password"
                                {...propsError("password", errores.password, "password-ayuda")}
                                required
                                className={`form-control ${
                                    errores.password ? "is-invalid" : ""
                                }`}
                                placeholder="Mínimo 6 caracteres"
                                value={formulario.password}
                                onChange={manejarCambio}
                                autoComplete="new-password"
                                minLength={6}
                            />

                            <div id="password-ayuda" className="form-text">
                                Usa al menos 6 caracteres.
                            </div>

                            {errores.password && (
                                <div id="password-error" className="invalid-feedback">
                                    {errores.password}
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label
                                htmlFor="confirmar"
                                className="form-label"
                            >
                                Confirmar contraseña
                            </label>

                            <input
                                type="password"
                                id="confirmar"
                                name="confirmar"
                                {...propsError("confirmar", errores.confirmar)}
                                required
                                className={`form-control ${
                                    errores.confirmar ? "is-invalid" : ""
                                }`}
                                placeholder="Repite tu contraseña"
                                value={formulario.confirmar}
                                onChange={manejarCambio}
                                autoComplete="new-password"
                            />

                            {errores.confirmar && (
                                <div id="confirmar-error" className="invalid-feedback">
                                    {errores.confirmar}
                                </div>
                            )}
                        </div>

                        <div className="mb-4">
                            <div className="form-check">
                                <input
                                    type="checkbox"
                                    id="aceptaTerminos"
                                    name="aceptaTerminos"
                                    {...propsError("aceptaTerminos", errores.aceptaTerminos)}
                                    required
                                    className={`form-check-input ${
                                        errores.aceptaTerminos
                                            ? "is-invalid"
                                            : ""
                                    }`}
                                    checked={formulario.aceptaTerminos}
                                    onChange={manejarCambio}
                                />

                                <label
                                    htmlFor="aceptaTerminos"
                                    className="form-check-label"
                                >
                                    Acepto los términos y condiciones.
                                </label>

                                {errores.aceptaTerminos && (
                                    <div id="aceptaTerminos-error" className="invalid-feedback">
                                        {errores.aceptaTerminos}
                                    </div>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-tienda w-100"
                            disabled={enviando}
                        >
                            {enviando ? "Creando cuenta..." : "Crear cuenta"}
                        </button>

                        <p className="enlace-auth">
                            ¿Ya tienes una cuenta?{" "}
                            <Link to="/login">
                                Inicia sesión aquí
                            </Link>
                        </p>
                    </form>
                </section>
            </main>

            <FooterTienda />
        </div>
    );
}

export default Registro;
