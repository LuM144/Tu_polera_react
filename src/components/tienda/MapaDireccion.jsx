import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function MapaDireccion({ alSeleccionar }) {
    const contenedor = useRef(null);
    const callbackSeleccion = useRef(alSeleccionar);

    useEffect(() => {
        callbackSeleccion.current = alSeleccionar;
    }, [alSeleccionar]);

    useEffect(() => {
        if (!contenedor.current) {
            return undefined;
        }

        const mapa = L.map(contenedor.current, {
            scrollWheelZoom: false,
            zoomControl: true,
        }).setView([-33.4489, -70.6693], 5);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(mapa);

        let marcador = null;

        mapa.on("click", (evento) => {
            const coordenadas = {
                latitud: Number(evento.latlng.lat.toFixed(6)),
                longitud: Number(evento.latlng.lng.toFixed(6)),
            };

            if (marcador) {
                marcador.setLatLng(evento.latlng);
            } else {
                marcador = L.circleMarker(evento.latlng, {
                    radius: 8,
                    color: "#c22a2b",
                    weight: 3,
                    fillColor: "#e53637",
                    fillOpacity: 0.9,
                }).addTo(mapa);
            }

            callbackSeleccion.current(coordenadas);
        });

        const frame = requestAnimationFrame(() => mapa.invalidateSize());

        return () => {
            cancelAnimationFrame(frame);
            mapa.remove();
        };
    }, []);

    return (
        <div
            ref={contenedor}
            className="selector-direccion-mapa"
            role="application"
            aria-label="Mapa para seleccionar el punto de despacho"
        />
    );
}

export default MapaDireccion;
