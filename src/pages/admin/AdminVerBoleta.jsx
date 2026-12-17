
import { Link } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";
import useAdminVerBoleta from "../../assets/js/admin/useAdminVerBoleta";
import {
    describirEstadoOrden,
    esOrdenPagada,
    esOrdenPendiente,
    formatearFecha
} from "../../assets/js/tienda/compras";

function MarcoPagina({ children }) {
    return (
        <div className="pagina-admin">
            <div className="container-fluid">
                <div className="row min-vh-100">
                    <AdminSidebar />

                    <main className="col-md-9 col-lg-10 bg-light p-4 p-md-5">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}

function AdminVerBoleta() {
    const {
        boleta,
        cargando,
        noEncontrada,
        error,
        subtotal,
        envio,
        total,
        neto,
        iva,
        formatoPrecio
    } = useAdminVerBoleta();

    if (cargando) {
        return (
            <MarcoPagina>
                <p role="status">Consultando boleta...</p>
            </MarcoPagina>
        );
    }

    if (!boleta) {
        return (
            <MarcoPagina>
                <h1 className="fw-bold">
                    {noEncontrada ? "Boleta no encontrada" : "No se pudo cargar la boleta"}
                </h1>

                <p className="text-muted">
                    {noEncontrada
                        ? "No existe una boleta con ese identificador."
                        : error}
                </p>

                <Link to="/admin/boletas" className="btn btn-primary">
                    Volver a boletas
                </Link>
            </MarcoPagina>
        );
    }

    const infoEstado = describirEstadoOrden(boleta);
    const pagada = esOrdenPagada(boleta);
    const pendiente = esOrdenPendiente(boleta);

    return (
        <MarcoPagina>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="fw-bold">
                        Detalle de boleta
                    </h1>

                    <p className="text-muted mb-0">
                        Número: {boleta.numero}
                    </p>
                </div>

                <Link
                    to="/admin/boletas"
                    className="btn btn-outline-secondary"
                >
                    Volver a boletas
                </Link>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <div className="row g-4">
                        <div className="col-md-6">
                            <h2 className="h5 fw-bold mb-3">
                                Información de la compra
                            </h2>

                            <p className="mb-2">
                                <strong>Boleta:</strong>{" "}
                                {boleta.numero}
                            </p>

                            <p className="mb-2">
                                <strong>Fecha:</strong>{" "}
                                {formatearFecha(boleta.fecha)}
                            </p>

                            <p className="mb-2">
                                <strong>Estado:</strong>{" "}
                                <span className={`badge text-bg-${infoEstado.bootstrap}`}>
                                    {infoEstado.texto}
                                </span>
                            </p>

                            {boleta.despacho?.direccion && (
                                <p className="mb-2">
                                    <strong>Despacho a:</strong>{" "}
                                    {boleta.despacho.direccion}
                                </p>
                            )}
                        </div>

                        <div className="col-md-6">
                            <h2 className="h5 fw-bold mb-3">
                                Datos del comprador
                            </h2>

                            <p className="mb-2">
                                <strong>Nombre:</strong>{" "}
                                {boleta.comprador || "—"}
                            </p>

                            <p className="mb-2">
                                <strong>RUT:</strong>{" "}
                                {boleta.rut || "—"}
                            </p>

                            {boleta.correo && (
                                <p className="mb-2">
                                    <strong>Correo:</strong>{" "}
                                    {boleta.correo}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <h2 className="h5 fw-bold mb-3">
                        Productos de la orden
                    </h2>

                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead className="table-dark">
                                <tr>
                                    <th className="text-white">
                                        Producto
                                    </th>

                                    <th className="text-white">
                                        Talla
                                    </th>

                                    <th className="text-center text-white">
                                        Cantidad
                                    </th>

                                    <th className="text-end text-white">
                                        Precio unitario
                                    </th>

                                    <th className="text-end text-white">
                                        Total
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {(boleta.items || []).map((item, indice) => (
                                    <tr key={indice}>
                                        <td>{item.nombre}</td>

                                        <td>{item.talla || "—"}</td>

                                        <td className="text-center">
                                            {item.cantidad}
                                        </td>

                                        <td className="text-end">
                                            {formatoPrecio(item.precio)}
                                        </td>

                                        <td className="text-end fw-semibold">
                                            {formatoPrecio(item.subtotal)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="row justify-content-end">
                <div className="col-12 col-md-6 col-lg-5">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h2 className="h5 fw-bold mb-3">
                                Resumen de la orden
                            </h2>

                            <div className="d-flex justify-content-between mb-2">
                                <span>Subtotal productos</span>
                                <span>{formatoPrecio(subtotal)}</span>
                            </div>

                            <div className="d-flex justify-content-between mb-2">
                                <span>Despacho</span>
                                <span>{formatoPrecio(envio)}</span>
                            </div>

                            <hr />

                            <div className="d-flex justify-content-between align-items-center">
                                <strong>{pagada ? "Total pagado" : "Total de la orden"}</strong>

                                <p className="h4 fw-bold mb-0">
                                    {formatoPrecio(total)}
                                </p>
                            </div>

                            <p className="text-muted small mt-2 mb-0">
                                Incluye neto {formatoPrecio(neto)} e IVA (19 %) {formatoPrecio(iva)}.
                            </p>

                            {pendiente && (
                                <div className="alert alert-warning mt-3 mb-0" role="status">
                                    Orden pendiente de pago. Todavía no hay un cobro registrado.
                                </div>
                            )}

                            {!pagada && !pendiente && (
                                <div className="alert alert-secondary mt-3 mb-0" role="status">
                                    Esta orden no está pagada. El total corresponde al
                                    monto de la orden, no necesariamente a un cobro realizado.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </MarcoPagina>
    );
}

export default AdminVerBoleta;
