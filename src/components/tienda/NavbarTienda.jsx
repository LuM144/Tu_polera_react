import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import useResumenCarrito from "../../assets/js/tienda/resumenCarrito";
import { formatearPrecio } from "../../assets/js/tienda/catalogo";
import Icono from "../Iconos";
import Logo from "../Logo";

const ENLACES = [
    { ruta: "/", texto: "Inicio", exacta: true },
    { ruta: "/productos", texto: "Productos" },
    { ruta: "/nosotros", texto: "Nosotros" },
    { ruta: "/blogs", texto: "Blog" },
    { ruta: "/contacto", texto: "Contacto" }
];

function NavbarTienda() {
    const { usuario } = useAuth();
    const resumenCarrito = useResumenCarrito();
    const { unidades, lineas, total } = resumenCarrito;

    // Al agregar un producto, el resumen se abre unos segundos como aviso.
    const [recienAgregado, setRecienAgregado] = useState(false);
    const unidadesPrevias = useRef(unidades);

    useEffect(() => {
        if (unidades > unidadesPrevias.current) {
            setRecienAgregado(true);
            unidadesPrevias.current = unidades;

            const temporizador = setTimeout(
                () => setRecienAgregado(false),
                2500
            );

            return () => clearTimeout(temporizador);
        }

        unidadesPrevias.current = unidades;
        return undefined;
    }, [unidades]);

    const textoCantidad = unidades === 1
        ? "1 producto"
        : `${unidades} productos`;

    return (
        <header className="cabecera-tienda">
            <div className="barra-anuncio">
                Ropa básica a precios accesibles · Despacho a todo Chile
            </div>

            <nav className="navbar navbar-expand-lg" aria-label="Navegación principal">
                <div className="container">
                    <Link className="navbar-brand" to="/" aria-label="Tu Polera, inicio">
                        <Logo />
                    </Link>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#menuTienda"
                        aria-controls="menuTienda"
                        aria-expanded="false"
                        aria-label="Abrir menú"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div className="collapse navbar-collapse" id="menuTienda">
                        <ul className="navbar-nav mx-auto">
                            {ENLACES.map(enlace => (
                                <li className="nav-item" key={enlace.ruta}>
                                    <NavLink
                                        className={({ isActive }) =>
                                            `nav-link${isActive ? " active" : ""}`
                                        }
                                        to={enlace.ruta}
                                        end={enlace.exacta}
                                    >
                                        {enlace.texto}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>

                        <div className="acciones-navbar">
                            <div
                                className={`carrito-navbar${recienAgregado ? " carrito-navbar-abierto" : ""}`}
                            >
                                <Link
                                    to="/carrito"
                                    className="btn btn-outline-dark"
                                    aria-label={`Carrito, ${textoCantidad}`}
                                >
                                    <Icono nombre="carrito" tamano={18} />
                                    Carrito
                                    {unidades > 0 && (
                                        <span
                                            className={`carrito-navbar-contador${recienAgregado ? " carrito-navbar-contador-pulso" : ""}`}
                                            aria-hidden="true"
                                        >
                                            {unidades}
                                        </span>
                                    )}
                                </Link>

                                <div className="carrito-navbar-panel" aria-live="polite">
                                    {recienAgregado && (
                                        <p className="carrito-navbar-aviso">
                                            Producto agregado al carrito
                                        </p>
                                    )}

                                    {lineas.length === 0 ? (
                                        <p className="carrito-navbar-vacio">
                                            Tu carrito está vacío.
                                        </p>
                                    ) : (
                                        <>
                                            <ul className="carrito-navbar-lista">
                                                {lineas.map(linea => (
                                                    <li key={linea.clave}>
                                                        <span className="carrito-navbar-nombre">
                                                            {linea.nombre}
                                                            {linea.talla && (
                                                                <small> · Talla {linea.talla}</small>
                                                            )}
                                                        </span>
                                                        <span className="carrito-navbar-cantidad">
                                                            {linea.cantidad} × {formatearPrecio(linea.precioUnitario)}
                                                        </span>
                                                        <strong>
                                                            {formatearPrecio(linea.subtotal)}
                                                        </strong>
                                                    </li>
                                                ))}
                                            </ul>

                                            <div className="carrito-navbar-total">
                                                <span>Total ({textoCantidad})</span>
                                                <strong>{formatearPrecio(total)}</strong>
                                            </div>

                                            <p className="carrito-navbar-nota">
                                                Precios con IVA incluido. Despacho no incluido.
                                            </p>
                                        </>
                                    )}

                                    <Link to="/carrito" className="btn btn-dark btn-sm w-100">
                                        Ver carrito
                                    </Link>
                                </div>
                            </div>

                            <Link
                                to={usuario ? "/usuario" : "/registro"}
                                className="btn btn-dark"
                            >
                                <Icono nombre="usuario" tamano={18} />
                                {usuario ? "Mi cuenta" : "Registro"}
                            </Link>
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
}

export default NavbarTienda;
