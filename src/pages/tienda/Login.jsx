
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import NavbarTienda from "../../components/tienda/NavbarTienda";
import FooterTienda from "../../components/tienda/FooterTienda";

import {
    validarCorreo
} from "../../assets/js/tienda/validacionesAuth";
import { enfocarPrimerError, propsError, sugerirCorreos } from "../../assets/js/tienda/ayudasFormulario";
import { useAuth } from "../../auth/useAuth";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { iniciarSesion } = useAuth();

    const [formulario, setFormulario] = useState({
        correo: "",
        password: ""
    });

    const [errores, setErrores] = useState({});
    const [mensaje] = useState(location.state?.mensaje || "");

    function manejarCambio(e) {
        const { name, value } = e.target;

        setFormulario({
            ...formulario,
            [name]: value
        });

        setErrores({
            ...errores,
            [name]: ""
        });
    }

    async function manejarLogin(e) {
    e.preventDefault();

    const nuevosErrores = {};

    if (!formulario.correo.trim()) {
        nuevosErrores.correo = "Ingresa tu correo electrónico.";
    } else if (!validarCorreo(formulario.correo)) {
        nuevosErrores.correo = "Ingresa un correo electrónico válido.";
    }

    if (!formulario.password) {
        nuevosErrores.password = "Ingresa tu contraseña.";
    }

    setErrores(nuevosErrores);

    if (Object.keys(nuevosErrores).length > 0) {
        enfocarPrimerError(e.currentTarget, nuevosErrores);
        return;
    }

    try {
        const usuario = await iniciarSesion(
            formulario.correo.trim().toLowerCase(),
            formulario.password
        );

        const destinoSolicitado = location.state?.from;

        if (destinoSolicitado?.pathname) {
            navigate(destinoSolicitado, { replace: true });
        } else if (usuario.rol === "administrador") {
            navigate("/admin");
        } else if (usuario.rol === "vendedor") {
            navigate("/admin/productos");
        } else {
            navigate("/usuario");
        }
    } catch (error) {
        if (error.status === 401 || error.status === 403) {
            setErrores({ password: "Correo o contraseña incorrectos." });
        } else if (error instanceof TypeError) {
            setErrores({ correo: "No se pudo conectar con el servidor." });
        } else {
            setErrores({ correo: error.message });
        }
    }
}

    return (
        <div className="pagina-tienda">
            <NavbarTienda />

            <main>
                <section className="container py-5">
                    <div className="encabezado-tienda text-center mb-5">
                        <span className="etiqueta">
                            Bienvenido de vuelta
                        </span>

                        <h1 className="titulo-seccion">
                            Iniciar sesión
                        </h1>

                        <p className="subtitulo-seccion">
                            Ingresa a tu cuenta para continuar.
                        </p>
                    </div>

                    <form
                        onSubmit={manejarLogin}
                        noValidate
                        className="formulario-auth"
                    >
                        {mensaje && (
                            <div className="alert alert-success" role="alert">
                                {mensaje}
                            </div>
                        )}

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
                                htmlFor="password"
                                className="form-label"
                            >
                                Contraseña
                            </label>

                            <input
                                type="password"
                                id="password"
                                name="password"
                                {...propsError("password", errores.password)}
                                required
                                className={`form-control ${
                                    errores.password ? "is-invalid" : ""
                                }`}
                                placeholder="Ingresa tu contraseña"
                                value={formulario.password}
                                onChange={manejarCambio}
                                autoComplete="current-password"
                            />

                            {errores.password && (
                                <div id="password-error" className="invalid-feedback">
                                    {errores.password}
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            className="btn btn-tienda w-100"
                        >
                            Iniciar sesión
                        </button>

                        <p className="enlace-auth">
                            ¿Todavía no tienes una cuenta?{" "}
                            <Link to="/registro">
                                Regístrate aquí
                            </Link>
                        </p>
                    </form>
                </section>
            </main>

            <FooterTienda />
        </div>
    );
}

export default Login;
