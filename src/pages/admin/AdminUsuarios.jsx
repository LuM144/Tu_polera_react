import { Link } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";
import useAdminUsuarios from "../../assets/js/admin/useAdminUsuarios";

function AdminUsuarios() {
    const { usuarios, cargando, error } = useAdminUsuarios();

    return (
        <div className="pagina-admin">
            <div className="container-fluid">
                <div className="row min-vh-100">
                    <AdminSidebar />

                    <main className="col-md-9 col-lg-10 bg-light p-4 p-md-5">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h1 className="fw-bold">
                                    Usuarios
                                </h1>

                                <p className="text-muted mb-0">
                                    Administra los usuarios de la tienda.
                                </p>
                            </div>

                            <Link
                                to="/admin/usuarios/editar"
                                className="btn btn-primary"
                            >
                                + Crear usuario
                            </Link>
                        </div>

                        <div className="card border-0 shadow-sm">
                            <div className="card-body">
                                <h2 className="h5 card-title mb-4">
                                    Lista de usuarios
                                </h2>

                                {error && (
                                    <div className="alert alert-danger" role="alert">
                                        {error}
                                    </div>
                                )}

                                <div className="table-responsive">
                                    <table className="table table-hover align-middle">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Nombre</th>
                                                <th>Correo</th>
                                                <th>RUT</th>
                                                <th>Rol</th>
                                                <th>Datos</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {cargando ? (
                                                <tr>
                                                    <td colSpan="6" className="text-center py-4" role="status">
                                                        Cargando usuarios...
                                                    </td>
                                                </tr>
                                            ) : error ? (
                                                <tr>
                                                    <td colSpan="6" className="text-center py-4 text-muted">
                                                        No se pudo cargar la lista.
                                                    </td>
                                                </tr>
                                            ) : usuarios.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan="6"
                                                        className="text-center py-4"
                                                    >
                                                        No hay usuarios registrados.
                                                    </td>
                                                </tr>
                                            ) : (
                                                usuarios.map(function (usuario) {
                                                    return (
                                                        <tr key={usuario.id}>
                                                            <td>{usuario.id}</td>
                                                            <td>{usuario.nombreCompleto}</td>
                                                            <td>{usuario.correo}</td>
                                                            <td>{usuario.rut}</td>
                                                            <td>{usuario.rolTexto}</td>

                                                            <td>
                                                                <Link
                                                                    to={`/admin/usuarios/ver/${usuario.id}`}
                                                                    className="btn btn-dark btn-sm text-white"
                                                                >
                                                                    Datos
                                                                </Link>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}

export default AdminUsuarios;