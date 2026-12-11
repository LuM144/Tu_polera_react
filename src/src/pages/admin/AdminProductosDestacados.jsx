import { Link } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";
import useAdminProductosDestacados from "../../assets/js/admin/useAdminProductosDestacados";
import { obtenerRutaImagen } from "../../assets/js/tienda/catalogo";

function AdminProductosDestacados() {
    const {
        productosVisibles,
        totalProductos,
        totalSeleccionados,
        busqueda,
        setBusqueda,
        estaSeleccionado,
        alternar,
        hayCambios,
        cargando,
        guardando,
        error,
        mensaje,
        guardar,
        descartar
    } = useAdminProductosDestacados();

    return (
        <div className="pagina-admin">
            <div className="container-fluid">
                <div className="row min-vh-100">
                    <AdminSidebar />

                    <main className="col-md-9 col-lg-10 admin-contenido p-4 p-md-5">
                        <h1 className="admin-titulo">Productos destacados</h1>
                        <p className="admin-subtitulo">
                            Elige los productos que se muestran en la página de inicio.
                            Solo se pueden destacar productos activos.
                        </p>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        {mensaje && (
                            <div className="alert alert-success" role="status">
                                {mensaje}
                            </div>
                        )}

                        {cargando ? (
                            <p role="status">Consultando productos...</p>
                        ) : (
                            <div className="card border-0 shadow-sm mb-4">
                                <div className="card-body">
                                    <div className="row g-3 align-items-end mb-3">
                                        <div className="col-md-6">
                                            <label
                                                htmlFor="buscarDestacado"
                                                className="form-label"
                                            >
                                                Buscar producto
                                            </label>

                                            <input
                                                id="buscarDestacado"
                                                type="text"
                                                className="form-control"
                                                placeholder="Nombre o código..."
                                                value={busqueda}
                                                onChange={evento =>
                                                    setBusqueda(evento.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="col-md-6 text-md-end">
                                            <span className="text-muted" role="status">
                                                {totalSeleccionados} destacado(s) de {totalProductos} producto(s) activo(s)
                                            </span>
                                        </div>
                                    </div>

                                    {productosVisibles.length === 0 ? (
                                        <p className="text-muted text-center py-4 mb-0">
                                            {totalProductos === 0
                                                ? "No hay productos activos."
                                                : "No se encontraron productos."}
                                        </p>
                                    ) : (
                                        <ul className="list-group">
                                            {productosVisibles.map(producto => {
                                                const id = `destacado-${producto.id}`;

                                                return (
                                                    <li
                                                        key={producto.id}
                                                        className="list-group-item d-flex align-items-center gap-3"
                                                    >
                                                        <input
                                                            id={id}
                                                            type="checkbox"
                                                            className="form-check-input mt-0"
                                                            checked={estaSeleccionado(producto.id)}
                                                            onChange={() => alternar(producto.id)}
                                                            disabled={guardando}
                                                        />

                                                        <img
                                                            src={obtenerRutaImagen(producto.imagen)}
                                                            alt=""
                                                            width="48"
                                                            height="48"
                                                            className="rounded"
                                                            style={{ objectFit: "cover" }}
                                                        />

                                                        <label htmlFor={id} className="flex-grow-1 mb-0">
                                                            <span className="fw-semibold d-block">
                                                                {producto.nombre}
                                                            </span>

                                                            {producto.codigo && (
                                                                <small className="text-muted">
                                                                    {producto.codigo}
                                                                </small>
                                                            )}
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="d-flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={guardar}
                                disabled={cargando || guardando || !hayCambios}
                            >
                                {guardando ? "Guardando..." : "Guardar selección"}
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={descartar}
                                disabled={cargando || guardando || !hayCambios}
                            >
                                Descartar cambios
                            </button>

                            <Link to="/admin/productos" className="btn btn-outline-dark">
                                Volver al catálogo
                            </Link>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}

export default AdminProductosDestacados;
