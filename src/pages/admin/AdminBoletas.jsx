
import { Link } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";
import useAdminBoletas from "../../assets/js/admin/useAdminBoletas";
import {
    ESTADOS_FILTRO,
    describirEstadoOrden,
    formatearFecha
} from "../../assets/js/tienda/compras";

function AdminBoletas() {
    const {
        busqueda,
        setBusqueda,
        estado,
        setEstado,
        boletas,
        totalElementos,
        pagina,
        totalPaginas,
        irAPagina,
        cargando,
        error,
        pagadasEnPagina,
        pendientesEnPagina,
        calcularTotal
    } = useAdminBoletas();

    return (
        <div className="pagina-admin">
            <div className="container-fluid">
                <div className="row min-vh-100">
                    <AdminSidebar />

                    <main className="col-md-9 col-lg-10 bg-light p-4 p-md-5">
                        <div className="mb-4">
                            <h1 className="fw-bold">Boletas</h1>
                            <p className="text-muted">
                                Consulta las órdenes y revisa sus comprobantes.
                            </p>
                        </div>

                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <div className="row g-3 mb-4">
                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Total de boletas
                                        </p>
                                        <h3 className="fw-bold">
                                            {cargando && boletas.length === 0 ? "—" : totalElementos}
                                        </h3>
                                        <small className="text-muted">
                                            Según los filtros aplicados
                                        </small>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Pagadas
                                        </p>
                                        <h3 className="fw-bold text-success">
                                            {cargando && boletas.length === 0 ? "—" : pagadasEnPagina}
                                        </h3>
                                        <small className="text-muted">
                                            En esta página
                                        </small>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">
                                        <p className="text-muted mb-1">
                                            Pendientes de pago
                                        </p>
                                        <h3 className="fw-bold text-warning">
                                            {cargando && boletas.length === 0 ? "—" : pendientesEnPagina}
                                        </h3>
                                        <small className="text-muted">
                                            En esta página
                                        </small>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card border-0 shadow-sm">
                            <div className="card-body">
                                <div className="row g-3 mb-4">
                                    <div className="col-md-8">
                                        <label
                                            htmlFor="buscarBoleta"
                                            className="form-label"
                                        >
                                            Buscar boleta
                                        </label>

                                        <input
                                            id="buscarBoleta"
                                            type="text"
                                            className="form-control"
                                            placeholder="Número, RUN o correo..."
                                            value={busqueda}
                                            onChange={(evento) =>
                                                setBusqueda(evento.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label
                                            htmlFor="filtroEstado"
                                            className="form-label"
                                        >
                                            Estado de la orden
                                        </label>

                                        <select
                                            id="filtroEstado"
                                            className="form-select"
                                            value={estado}
                                            onChange={(evento) =>
                                                setEstado(evento.target.value)
                                            }
                                        >
                                            <option value="todas">
                                                Todos los estados
                                            </option>
                                            {ESTADOS_FILTRO.map((opcion) => (
                                                <option
                                                    key={opcion.valor}
                                                    value={opcion.valor}
                                                >
                                                    {opcion.texto}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="table-responsive">
                                    <table className="table table-hover align-middle">
                                        <thead className="table-dark">
                                            <tr>
                                                <th className="text-white">Boleta</th>
                                                <th className="text-white">Fecha</th>
                                                <th className="text-white">Comprador</th>
                                                <th className="text-white">Estado</th>
                                                <th className="text-white">Total</th>
                                                <th className="text-white">Acciones</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {boletas.map((boleta) => {
                                                const infoEstado = describirEstadoOrden(boleta);

                                                return (
                                                    <tr key={boleta.id}>
                                                        <td>{boleta.numero}</td>

                                                        <td>{formatearFecha(boleta.fecha)}</td>

                                                        <td>
                                                            <div className="fw-semibold">
                                                                {boleta.comprador || "—"}
                                                            </div>
                                                            <small className="text-muted">
                                                                {boleta.rut}
                                                            </small>
                                                        </td>

                                                        <td>
                                                            <span
                                                                className={`badge text-bg-${infoEstado.bootstrap}`}
                                                            >
                                                                {infoEstado.texto}
                                                            </span>
                                                        </td>

                                                        <td className="fw-semibold">
                                                            $
                                                            {calcularTotal(
                                                                boleta
                                                            ).toLocaleString("es-CL")}
                                                        </td>

                                                        <td>
                                                            <Link
                                                                to={`/admin/boletas/ver/${boleta.id}`}
                                                                className="btn btn-outline-primary btn-sm"
                                                            >
                                                                Ver boleta
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                );
                                            })}

                                            {boletas.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan="6"
                                                        className="text-center py-4 text-muted"
                                                    >
                                                        {cargando
                                                            ? "Consultando boletas..."
                                                            : error
                                                                ? "No se pudo cargar el historial."
                                                                : "No se encontraron boletas."}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                    <p className="text-muted small mb-0" role="status">
                                        Mostrando {boletas.length} de {totalElementos} boletas
                                        {" "}· Página {pagina + 1} de {Math.max(totalPaginas, 1)}
                                    </p>

                                    <div className="btn-group" role="group" aria-label="Paginación">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary btn-sm"
                                            disabled={cargando || pagina <= 0}
                                            onClick={() => irAPagina(pagina - 1)}
                                        >
                                            Anterior
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary btn-sm"
                                            disabled={cargando || pagina + 1 >= totalPaginas}
                                            onClick={() => irAPagina(pagina + 1)}
                                        >
                                            Siguiente
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}

export default AdminBoletas;
