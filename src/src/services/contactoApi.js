import { API_URL } from "./api";

// Endpoint público: se llama sin sesión a propósito, para que un token
// vencido no cierre la sesión del visitante ni bloquee el envío.
export async function enviarMensajeContacto(datos, signal) {
    const respuesta = await fetch(`${API_URL}/api/v1/contacto/mensajes`, {
        method: "POST",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            nombre: datos.nombre,
            apellido: datos.apellido,
            correo: datos.correo,
            telefono: datos.telefono,
            mensaje: datos.mensaje,
        }),
        signal,
    });

    const cuerpo = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
        const error = new Error(
            cuerpo?.mensaje ||
            cuerpo?.message ||
            cuerpo?.error ||
            (respuesta.status === 429
                ? "Has enviado demasiados mensajes. Espera un momento e inténtalo nuevamente."
                : `Error ${respuesta.status}`)
        );
        error.status = respuesta.status;
        error.detalle = cuerpo;
        throw error;
    }

    return {
        // El mensaje solo está recibido cuando el servidor responde 202.
        aceptado: respuesta.status === 202,
        status: respuesta.status,
        id: cuerpo?.id ?? null,
        estado: cuerpo?.estado ?? null,
        fechaRecepcion: cuerpo?.fechaRecepcion ?? null,
    };
}
