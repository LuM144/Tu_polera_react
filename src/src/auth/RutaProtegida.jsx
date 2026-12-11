import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

function RutaProtegida({ roles }) {
    const { usuario, cargando } = useAuth();
    const location = useLocation();

    if (cargando) {
        return (
            <main className="container py-5">
                <p role="status">Validando sesión...</p>
            </main>
        );
    }

    if (!usuario) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (roles && !roles.includes(usuario.rol)) {
        return <Navigate to="/usuario" replace />;
    }

    return <Outlet />;
}

export default RutaProtegida;