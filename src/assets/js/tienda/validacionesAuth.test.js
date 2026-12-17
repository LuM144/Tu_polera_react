import { describe, expect, it } from "vitest";
import { normalizarRut, validarCorreo, validarRutChileno } from "./validacionesAuth";

describe("validarCorreo", () => {
    it.each(["ana@gmail.com", "  ana.perez@duocuc.cl  ", "a+b@sub.dominio.cl"])(
        "acepta el correo válido %s",
        correo => {
            expect(validarCorreo(correo)).toBe(true);
        }
    );

    it.each(["", "ana", "ana@", "ana@gmail", "ana perez@gmail.com", "@gmail.com"])(
        "rechaza el correo inválido %j",
        correo => {
            expect(validarCorreo(correo)).toBe(false);
        }
    );
});

describe("validarRutChileno", () => {
    it("acepta un RUT con dígito verificador correcto, con o sin formato", () => {
        expect(validarRutChileno("12.345.678-5")).toBe(true);
        expect(validarRutChileno("123456785")).toBe(true);
    });

    it("acepta el dígito verificador K en mayúscula o minúscula", () => {
        expect(validarRutChileno("10.000.013-K")).toBe(true);
        expect(validarRutChileno("10000013k")).toBe(true);
    });

    it("rechaza un dígito verificador incorrecto", () => {
        expect(validarRutChileno("12.345.678-9")).toBe(false);
    });

    it("rechaza RUT demasiado cortos, largos o con letras", () => {
        expect(validarRutChileno("123-4")).toBe(false);
        expect(validarRutChileno("1234567890")).toBe(false);
        expect(validarRutChileno("12.34A.678-5")).toBe(false);
    });
});

describe("normalizarRut", () => {
    it("quita puntos, guion y espacios y deja la K en mayúscula", () => {
        expect(normalizarRut(" 7.654.321-k ")).toBe("7654321K");
    });
});
