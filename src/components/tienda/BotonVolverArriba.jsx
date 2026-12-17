import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// Distancia (en px) que hay que bajar para que aparezca el botón.
const UMBRAL = 480;

/**
 * Botón flotante "Volver arriba" para las páginas de la tienda.
 * No se muestra en el panel administrativo.
 */
function BotonVolverArriba() {
    const { pathname } = useLocation();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const revisar = () => setVisible(window.scrollY > UMBRAL);

        revisar();
        window.addEventListener("scroll", revisar, { passive: true });

        return () => window.removeEventListener("scroll", revisar);
    }, []);

    if (pathname.startsWith("/admin")) {
        return null;
    }

    const subir = () => {
        const reducir = window.matchMedia?.(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        window.scrollTo({ top: 0, behavior: reducir ? "instant" : "smooth" });
    };

    return (
        <button
            type="button"
            className={`boton-volver-arriba${visible ? " visible" : ""}`}
            onClick={subir}
            aria-label="Volver arriba"
            title="Volver arriba"
            tabIndex={visible ? 0 : -1}
            aria-hidden={!visible}
        >
            <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
            >
                <path d="M12 19V5 M5 12l7-7 7 7" />
            </svg>
        </button>
    );
}

export default BotonVolverArriba;
