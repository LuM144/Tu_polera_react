// Utilidades para que los campos numéricos solo acepten números.
//
// Un <input type="number"> por sí solo deja escribir "-", "+", "e" y "E"
// (notación científica) y deja pegar números negativos. Estas utilidades
// bloquean esas teclas, rechazan lo pegado que no sea un número válido y
// limpian el valor en onChange por si llega por otra vía (arrastrar texto,
// autocompletar). La validación al enviar el formulario se mantiene igual:
// esto solo evita que el usuario llegue a escribir un valor inválido.

const OPCIONES_POR_DEFECTO = { decimales: false, negativos: false };

// Deja solo dígitos (y un punto decimal y un signo "-" inicial si se permiten).
// La coma decimal se convierte en punto.
export function limpiarNumero(texto, opciones = {}) {
    const { decimales, negativos } = { ...OPCIONES_POR_DEFECTO, ...opciones };
    const original = String(texto ?? "").trim();
    const esNegativo = negativos && original.startsWith("-");

    let valor = original
        .replace(/,/g, ".")
        .replace(decimales ? /[^0-9.]/g : /[^0-9]/g, "");

    if (decimales) {
        const [entero, ...resto] = valor.split(".");
        valor = resto.length > 0 ? `${entero}.${resto.join("")}` : entero;
    }

    return esNegativo ? `-${valor}` : valor;
}

// ¿Es este carácter válido en el campo? Se usa una lista de permitidos
// (no de prohibidos): así ningún símbolo raro (!, #, @, %, etc.) se cuela,
// incluso en navegadores como Firefox o Safari, que dejan escribir cualquier
// carácter en un <input type="number">.
function caracterPermitido(caracter, { decimales, negativos }) {
    if (/^[0-9]$/.test(caracter)) return true;
    if (decimales && (caracter === "." || caracter === ",")) return true;
    if (negativos && caracter === "-") return true;

    return false;
}

// Devuelve las props para un campo numérico. Uso:
//   <input type="number" min="0" {...propsCampoNumerico(manejarCambio)} />
//   <input {...propsCampoNumerico(manejarCambio, { decimales: true })} />
// El manejador recibe el evento como siempre, con evento.target.value ya limpio.
export function propsCampoNumerico(alCambiar, opciones = {}) {
    const config = { ...OPCIONES_POR_DEFECTO, ...opciones };

    return {
        inputMode: config.decimales ? "decimal" : "numeric",

        // Teclas de un solo carácter (letras, símbolos, espacio). Las teclas
        // de control (Borrar, flechas, Tab, Enter) tienen nombres largos y pasan.
        onKeyDown(evento) {
            if (
                evento.key.length === 1 &&
                !evento.ctrlKey &&
                !evento.metaKey &&
                !caracterPermitido(evento.key, config)
            ) {
                evento.preventDefault();
            }
        },

        // Segunda barrera para teclados de celular y métodos de entrada que
        // no envían keydown útiles: revisa el texto antes de insertarlo.
        onBeforeInput(evento) {
            const texto = evento.data ?? "";

            if ([...texto].some(caracter => !caracterPermitido(caracter, config))) {
                evento.preventDefault();
            }
        },

        onPaste(evento) {
            const pegado = evento.clipboardData?.getData("text") ?? "";
            const limpio = limpiarNumero(pegado, config);

            if (limpio === "" || limpio !== pegado.trim().replace(/,/g, ".")) {
                evento.preventDefault();
            }
        },

        onChange(evento) {
            const limpio = limpiarNumero(evento.target.value, config);

            if (limpio !== evento.target.value) {
                evento.target.value = limpio;
            }

            alCambiar(evento);
        }
    };
}

// Para teléfonos: solo dígitos y los símbolos + ( ) . - y espacio.
export function limpiarTelefono(texto) {
    return String(texto ?? "").replace(/[^0-9+() .-]/g, "");
}

// Largo máximo de un RUT con formato: "12.345.678-K" tiene 12 caracteres.
export const LARGO_MAXIMO_RUT = 12;

// Limpia y da formato al RUT mientras se escribe:
// - solo acepta dígitos y la K, y la K solo como dígito verificador (al final);
// - como máximo 9 caracteres útiles (8 dígitos de cuerpo + verificador);
// - agrega los puntos y el guion solo: "123456785" -> "12.345.678-5".
export function limpiarRut(texto) {
    let valor = String(texto ?? "").toUpperCase().replace(/[^0-9K]/g, "");

    // Una K solo puede ir al final: se quitan las que aparezcan antes.
    const terminaEnK = valor.endsWith("K");
    valor = valor.replace(/K/g, "");
    if (terminaEnK && valor.length > 0) valor += "K";

    valor = valor.slice(0, 9);

    if (valor.length < 2) return valor;

    const cuerpo = valor.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${cuerpo}-${valor.slice(-1)}`;
}

// Para el número de calle: dígitos, letras y los símbolos "/" y "-",
// para aceptar casos como "1234", "1234-B" o "S/N". No permite que empiece
// con "-" (no hay números de calle negativos).
export function limpiarNumeroCalle(texto) {
    return String(texto ?? "")
        .replace(/[^0-9a-zA-Z/ -]/g, "")
        .replace(/^[\s-]+/, "")
        .toUpperCase();
}

// Un número de calle válido tiene al menos un dígito, o es "S/N".
export function esNumeroCalleValido(texto) {
    const valor = String(texto ?? "").trim().toUpperCase();
    return valor === "S/N" || /^\d/.test(valor);
}

// Para campos que solo llevan texto (nombres, apellidos, comuna, región, color):
// deja letras de cualquier idioma (con tildes, ñ, ü), espacios, apóstrofo y guion,
// para aceptar nombres como "María José", "O'Higgins" o "Llay-Llay".
// Quita números y otros símbolos.
export function limpiarSoloTexto(texto) {
    return String(texto ?? "")
        .replace(/[^\p{L}\p{M} '’-]/gu, "")
        .replace(/^[\s'’-]+/, "");
}

// Comprueba al enviar que el texto tenga solo letras, espacios, apóstrofo o guion.
export function esSoloTexto(texto) {
    return /^\p{L}[\p{L}\p{M} '’-]*$/u.test(String(texto ?? "").trim());
}
