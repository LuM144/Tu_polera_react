import { Link } from "react-router-dom";
import Logo from "../Logo";
import { useAuth } from "../../auth/useAuth";

function FooterTienda() {
    const { usuario } = useAuth();

    return (
        <footer className="pie-tienda">
            <div className="container">
                <div className="row g-4">
                    <div className="col-md-5">
                        <Logo variante="claro" />

                        <p className="pie-descripcion">
                            Tienda online de prendas básicas, cómodas y
                            accesibles: poleras, polerones, gorras y más.
                            Consulta las medidas de cada prenda y calcula el
                            despacho según tu dirección.
                        </p>
                    </div>

                    <nav
                        className="col-6 col-md-3"
                        aria-labelledby="pie-titulo-navegacion"
                    >
                        <h2 id="pie-titulo-navegacion">Navegación</h2>

                        <ul className="list-unstyled">
                            <li><Link to="/">Inicio</Link></li>
                            <li><Link to="/productos">Productos</Link></li>
                            <li><Link to="/nosotros">Nosotros</Link></li>
                            <li><Link to="/blogs">Blog</Link></li>
                            <li><Link to="/contacto">Contacto</Link></li>
                        </ul>
                    </nav>

                    <nav
                        className="col-6 col-md-4"
                        aria-labelledby="pie-titulo-cuenta"
                    >
                        <h2 id="pie-titulo-cuenta">Tu cuenta</h2>

                        <ul className="list-unstyled">
                            <li>
                                <Link to={usuario ? "/usuario" : "/registro"}>
                                    {usuario ? "Mi cuenta" : "Registrarse"}
                                </Link>
                            </li>

                            {usuario && (
                                <li>
                                    <Link to="/usuario/compras">Mis compras</Link>
                                </li>
                            )}

                            <li><Link to="/carrito">Mi carrito</Link></li>
                        </ul>
                    </nav>
                </div>

                <hr className="pie-separador" />

                <p className="pie-derechos">
                    <small>© 2026 Tu Polera · Tienda online, sin local de atención al público</small>
                </p>
            </div>
        </footer>
    );
}

export default FooterTienda;
