
import AdminSidebar from "../../components/admin/AdminSidebar";
import useAdminReportes from "../../assets/js/admin/useAdminReportes";

function AdminReportes() {
    const {
        cargando,
        error,
        truncado,
        totalVendido,
        pagadas,
        pendientes,
        unidadesVendidas,
        listaProductos
    } = useAdminReportes();

    const sinDatos = cargando || Boolean(error);

    return (
        <div className="pagina-admin">
            <div className="container-fluid">
                <div className="row min-vh-100">
                    <AdminSidebar />

                    <main className="col-md-9 col-lg-10 bg-light p-4 p-md-5">
                        <div className="mb-4">
                            <h1 className="fw-bold">Reportes</h1>

                            <p className="text-muted">
                                Revisa las ventas y el rendimiento de los productos.
                            </p>
                        </div>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        {truncado && !error && (
                            <div className="alert alert-warning" role="status">
                                Hay demasiadas boletas pagadas para procesarlas todas aquí.
                                Los totales son parciales.
                            </div>
                        )}

                        <div className="row g-3 mb-4">
                            <div className="col-md-6 col-xl-3">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Total vendido
                                        </p>

                                        <h3 className="fw-bold">
                                            {sinDatos
                                                ? "—"
                                                : `$${totalVendido.toLocaleString("es-CL")}`}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 col-xl-3">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Compras pagadas
                                        </p>

                                        <h3 className="fw-bold text-success">
                                            {sinDatos ? "—" : pagadas.length}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 col-xl-3">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Pendientes de pago
                                        </p>

                                        <h3 className="fw-bold text-warning">
                                            {sinDatos ? "—" : pendientes}
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-6 col-xl-3">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Unidades vendidas
                                        </p>

                                        <h3 className="fw-bold">
                                            {sinDatos ? "—" : unidadesVendidas}
                                        </h3>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card border-0 shadow-sm">
                            <div className="card-body">
                                <h2 className="h5 fw-bold mb-3">
                                    Productos más vendidos
                                </h2>

                                <div className="table-responsive">
                                    <table className="table table-hover align-middle">
                                        <thead className="table-dark">
                                            <tr>
                                                <th className="text-white">Producto</th>
                                                <th className="text-white">Unidades vendidas</th>
                                                <th className="text-white">Total generado</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {listaProductos.map((producto) => (
                                                <tr key={producto.clave}>
                                                    <td>{producto.nombre}</td>

                                                    <td>{producto.cantidad}</td>

                                                    <td>
                                                        ${producto.total.toLocaleString("es-CL")}
                                                    </td>
                                                </tr>
                                            ))}

                                            {listaProductos.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan="3"
                                                        className="text-center text-muted py-4"
                                                    >
                                                        {cargando
                                                            ? "Calculando reporte..."
                                                            : error
                                                                ? "No se pudo generar el reporte."
                                                                : "Todavía no hay ventas pagadas."}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <p className="text-muted small mb-0">
                                    Se consideran únicamente las órdenes pagadas. Las órdenes
                                    pendientes no cuentan como venta.
                                </p>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}

export default AdminReportes;
