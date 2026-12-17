
import { useState } from "react";
import Icono from "../Iconos";
import MapaDireccion from "./MapaDireccion";
import useRegionesComunas from "../../assets/js/tienda/useRegionesComunas";
import { esNumeroCalleValido, limpiarNumeroCalle } from "../../assets/js/entradaNumerica";

// Permite ingresar una dirección de despacho manualmente.
function SelectorDireccion({ destino, alSeleccionar, alLimpiar }) {
    const [calle, setCalle] = useState("");
    const [numero, setNumero] = useState("");
    // Ids de región y comuna (como texto, por el <select>).
    const [idRegion, setIdRegion] = useState("");
    const [idComuna, setIdComuna] = useState("");
    const [referencia, setReferencia] = useState("");
    const [coordenadas, setCoordenadas] = useState(null);
    const [error, setError] = useState("");

    const { regiones, comunas, errorRegiones } = useRegionesComunas(idRegion);

    const regionElegida = regiones.find(item => String(item.id) === idRegion);
    const comunaElegida = comunas.find(item => String(item.id) === idComuna);

    function cambiarRegion(evento) {
        setIdRegion(evento.target.value);
        setIdComuna("");
    }

    function seleccionarDireccion(evento) {
        evento.preventDefault();

        const datos = {
            calle: calle.trim(),
            numero: numero.trim(),
            comuna: comunaElegida?.nombre ?? "",
            region: regionElegida?.nombre ?? "",
            idComuna: comunaElegida ? Number(comunaElegida.id) : null,
            idRegion: regionElegida ? Number(regionElegida.id) : null,
            referencia: referencia.trim()
        };

        if (
            !datos.calle ||
            !datos.numero ||
            !datos.comuna ||
            !datos.region
        ) {
            setError("Selecciona la región y la comuna, y completa la calle y el número.");
            return;
        }

        if (!esNumeroCalleValido(datos.numero)) {
            setError("El número debe empezar con un dígito (por ejemplo 1234 o 1234-B) o ser S/N.");
            return;
        }

        if (!coordenadas) {
            setError("Marca el punto de entrega en el mapa para cotizar el despacho.");
            return;
        }

        const direccion = `${datos.calle} ${datos.numero}, ${datos.comuna}, ${datos.region}, Chile`;

        alSeleccionar({
            ...datos,
            direccion,
            latitud: coordenadas.latitud,
            longitud: coordenadas.longitud,
            codigoPais: "CL",
            metodoSeleccion: "manual",
        });

        setError("");
    }

    function cambiarDireccion() {
        alLimpiar();
        setCalle("");
        setNumero("");
        setIdRegion("");
        setIdComuna("");
        setReferencia("");
        setCoordenadas(null);
        setError("");
    }

    return (
        <div className="selector-direccion">
            {destino ? (
                <div className="selector-direccion-resumen">
                    <p className="despacho-direccion">
                        <Icono nombre="mapa" tamano={16} />
                        {destino.direccion}
                    </p>

                    <ul className="selector-direccion-datos">
                        <li>
                            <span>Comuna</span> {destino.comuna}
                        </li>

                        <li>
                            <span>Región</span> {destino.region}
                        </li>

                        {destino.referencia && (
                            <li>
                                <span>Referencia</span> {destino.referencia}
                            </li>
                        )}
                        <li>
                            <span>Punto</span> {destino.latitud}, {destino.longitud}
                        </li>
                    </ul>

                    <p className="selector-direccion-estados">
                        <span className="estado-verificada">
                            Punto seleccionado en el mapa
                        </span>
                    </p>

                    <p className="carrito-nota">
                        Confirma que el punto marcado coincida con la dirección escrita.
                    </p>

                    <button
                        type="button"
                        className="btn btn-outline-dark btn-sm"
                        onClick={cambiarDireccion}
                    >
                        Cambiar dirección
                    </button>
                </div>
            ) : (
                <form onSubmit={seleccionarDireccion}>
                    <p className="carrito-nota">
                        Ingresa la dirección y marca el punto exacto de entrega en el mapa.
                    </p>

                    {errorRegiones && (
                        <div className="alert alert-danger" role="alert">
                            {errorRegiones}
                        </div>
                    )}

                    <div className="mb-3">
                        <label htmlFor="regionDespacho" className="form-label">
                            Región
                        </label>

                        <select
                            id="regionDespacho"
                            className="form-select"
                            value={idRegion}
                            onChange={cambiarRegion}
                            required
                        >
                            <option value="">Selecciona una región</option>

                            {regiones.map(item => (
                                <option key={item.id} value={item.id}>
                                    {item.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mb-3">
                        <label htmlFor="comunaDespacho" className="form-label">
                            Comuna
                        </label>

                        <select
                            id="comunaDespacho"
                            className="form-select"
                            value={idComuna}
                            onChange={evento => setIdComuna(evento.target.value)}
                            disabled={!idRegion}
                            required
                        >
                            <option value="">
                                {idRegion ? "Selecciona una comuna" : "Primero elige una región"}
                            </option>

                            {comunas.map(item => (
                                <option key={item.id} value={item.id}>
                                    {item.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mb-3">
                        <label htmlFor="calleDespacho" className="form-label">
                            Calle
                        </label>

                        <input
                            id="calleDespacho"
                            type="text"
                            className="form-control"
                            value={calle}
                            onChange={evento => setCalle(evento.target.value)}
                            placeholder="Ej. Avenida Providencia"
                            maxLength={120}
                            required
                        />
                    </div>

                    <label className="form-label" htmlFor="mapaDireccion">
                        Punto de entrega
                    </label>

                    <MapaDireccion
                        alSeleccionar={nuevaCoordenada => {
                            setCoordenadas(nuevaCoordenada);
                            setError("");
                        }}
                    />

                    <p className="carrito-nota" role="status">
                        {coordenadas
                            ? `Punto seleccionado: ${coordenadas.latitud}, ${coordenadas.longitud}`
                            : "Haz clic en el mapa para marcar el punto de entrega."}
                    </p>

                    <div className="mb-3">
                        <label htmlFor="numeroDespacho" className="form-label">
                            Número
                        </label>

                        <input
                            id="numeroDespacho"
                            type="text"
                            className="form-control"
                            value={numero}
                            onChange={evento => setNumero(limpiarNumeroCalle(evento.target.value))}
                            placeholder="Ej. 1234, 1234-B o S/N"
                            maxLength={20}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label
                            htmlFor="referenciaDespacho"
                            className="form-label"
                        >
                            Referencia adicional (opcional)
                        </label>

                        <input
                            id="referenciaDespacho"
                            type="text"
                            className="form-control"
                            value={referencia}
                            onChange={evento => setReferencia(evento.target.value)}
                            placeholder="Ej. Departamento 402, casa azul"
                            maxLength={150}
                        />
                    </div>

                    {error && (
                        <p className="text-danger mt-2" role="alert">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="btn btn-dark"
                        disabled={!coordenadas}
                    >
                        Cotizar despacho
                    </button>
                </form>
            )}
        </div>
    );
}

export default SelectorDireccion;
