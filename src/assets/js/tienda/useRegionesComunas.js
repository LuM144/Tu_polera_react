import { useEffect, useState } from "react";
import { listarComunas, listarRegiones } from "../../../services/regionesService";

// Carga las regiones al montar y las comunas de la región elegida.
// Lo usan el registro de usuarios y la dirección de despacho del carrito.
// idRegion es el id de la región como texto (el value del <select>), o "".
function useRegionesComunas(idRegion) {
    const [regiones, setRegiones] = useState([]);
    const [errorRegiones, setErrorRegiones] = useState("");

    // Se guarda a qué región pertenecen las comunas cargadas, para no mostrar
    // las de la región anterior mientras llegan las nuevas.
    const [comunasCargadas, setComunasCargadas] = useState({
        idRegion: "",
        lista: []
    });

    useEffect(() => {
        let cancelado = false;

        listarRegiones()
            .then(datos => {
                if (!cancelado) setRegiones(datos);
            })
            .catch(() => {
                if (!cancelado) {
                    setErrorRegiones(
                        "No se pudieron cargar las regiones. Verifica que el servidor esté disponible."
                    );
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    useEffect(() => {
        if (!idRegion) return;

        let cancelado = false;

        listarComunas(idRegion)
            .then(datos => {
                if (!cancelado) setComunasCargadas({ idRegion, lista: datos });
            })
            .catch(() => {
                if (!cancelado) setComunasCargadas({ idRegion, lista: [] });
            });

        return () => {
            cancelado = true;
        };
    }, [idRegion]);

    const comunas =
        idRegion && comunasCargadas.idRegion === idRegion
            ? comunasCargadas.lista
            : [];

    return { regiones, comunas, errorRegiones };
}

export default useRegionesComunas;
