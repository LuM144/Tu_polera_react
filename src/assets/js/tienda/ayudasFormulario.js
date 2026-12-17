// Ayudas compartidas por los formularios de la tienda (login, registro y contacto).

// Dominios que se sugieren al escribir un correo electrónico.
export const DOMINIOS_CORREO = [
    "gmail.com",
    "hotmail.com",
    "outlook.com",
    "yahoo.com",
    "icloud.com",
    "duocuc.cl"
];

// Devuelve hasta `limite` correos completos a partir de lo que la persona
// lleva escrito. Ej.: "ana@g" -> ["ana@gmail.com"].
export function sugerirCorreos(texto, dominios = DOMINIOS_CORREO, limite = 5) {
    const valor = String(texto ?? "").trim().toLowerCase();

    if (!valor || /\s/.test(valor)) {
        return [];
    }

    const partes = valor.split("@");

    if (partes.length > 2 || !partes[0]) {
        return [];
    }

    const [usuario, dominioEscrito = ""] = partes;

    return dominios
        .filter(dominio =>
            dominio.startsWith(dominioEscrito) && dominio !== dominioEscrito
        )
        .slice(0, limite)
        .map(dominio => `${usuario}@${dominio}`);
}

// Atributos de accesibilidad para un campo según su error de validación.
// El mensaje de error debe tener el id `${id}-error`; `ayudaId` es opcional
// y apunta a un texto de ayuda que se lee siempre.
export function propsError(id, error, ayudaId) {
    const descripciones = [ayudaId, error ? `${id}-error` : null]
        .filter(Boolean)
        .join(" ");

    return {
        "aria-invalid": error ? "true" : undefined,
        "aria-describedby": descripciones || undefined
    };
}

// Lleva el foco al primer campo con error, en el orden en que se validó.
export function enfocarPrimerError(formulario, errores) {
    const primero = Object.keys(errores).find(clave => errores[clave]);

    if (!formulario || !primero) {
        return;
    }

    formulario.querySelector(`[name="${primero}"]`)?.focus();
}
