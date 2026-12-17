import { describe, expect, it } from "vitest";
import { enfocarPrimerError, propsError, sugerirCorreos } from "./ayudasFormulario";

describe("sugerirCorreos", () => {
    it("propone dominios completos a partir del usuario escrito", () => {
        expect(sugerirCorreos("ana", ["gmail.com", "hotmail.com"])).toEqual([
            "ana@gmail.com",
            "ana@hotmail.com"
        ]);
    });

    it("filtra por el comienzo del dominio y normaliza a minúsculas", () => {
        expect(sugerirCorreos("Ana@HO")).toEqual(["ana@hotmail.com"]);
    });

    it("no sugiere nada cuando el dominio ya está completo", () => {
        expect(sugerirCorreos("ana@gmail.com")).not.toContain("ana@gmail.com");
    });

    it("no sugiere con texto vacío, espacios o más de una arroba", () => {
        expect(sugerirCorreos("")).toEqual([]);
        expect(sugerirCorreos("ana perez")).toEqual([]);
        expect(sugerirCorreos("a@b@c")).toEqual([]);
        expect(sugerirCorreos("@gmail")).toEqual([]);
    });

    it("respeta el límite de sugerencias", () => {
        expect(sugerirCorreos("ana", undefined, 2)).toHaveLength(2);
    });
});

describe("propsError", () => {
    it("no marca el campo cuando no hay error", () => {
        expect(propsError("correo", "")).toEqual({
            "aria-invalid": undefined,
            "aria-describedby": undefined
        });
    });

    it("marca el campo y enlaza el mensaje de error y la ayuda", () => {
        expect(propsError("rut", "RUT inválido", "rut-ayuda")).toEqual({
            "aria-invalid": "true",
            "aria-describedby": "rut-ayuda rut-error"
        });
    });
});

describe("enfocarPrimerError", () => {
    it("enfoca el primer campo con error según el orden de validación", () => {
        document.body.innerHTML = `
            <form>
                <input name="nombre" />
                <input name="correo" />
                <input name="rut" />
            </form>`;
        const formulario = document.querySelector("form");

        enfocarPrimerError(formulario, { nombre: "", rut: "Falta", correo: "Falta" });

        expect(document.activeElement).toBe(formulario.querySelector('[name="rut"]'));
    });
});
