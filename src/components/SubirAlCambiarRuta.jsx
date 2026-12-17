import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Lleva la ventana al inicio cada vez que cambia la ruta.
 *
 * - Solo reacciona al cambio de pathname: los filtros de /productos viven
 *   en la query string (?categoria=...) y no deben hacer saltar la página.
 * - Si la URL trae un ancla (#seccion), se respeta y se va a ese elemento.
 * - Con el botón "atrás" o "adelante" (navegación POP) no se fuerza nada,
 *   para que el navegador pueda restaurar la posición anterior.
 * - El salto es inmediato ("instant"): no hay animación que marear ni que
 *   chocar con prefers-reduced-motion.
 */
function SubirAlCambiarRuta() {
    const { pathname, hash } = useLocation();
    const tipoNavegacion = useNavigationType();

    useLayoutEffect(() => {
        if (tipoNavegacion === "POP") {
            return;
        }

        if (hash) {
            const destino = document.getElementById(decodeURIComponent(hash.slice(1)));

            if (destino) {
                destino.scrollIntoView({ block: "start" });
                return;
            }
        }

        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        // hash queda fuera de las dependencias a propósito: cambiar solo
        // el ancla dentro de la misma página lo maneja el navegador.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    return null;
}

export default SubirAlCambiarRuta;
