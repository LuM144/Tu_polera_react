import { describe, expect, it } from "vitest";
import { calcularResumenCarrito } from "./resumenCarrito";

describe("calcularResumenCarrito", () => {
    it("suma unidades y total con descuentos aplicados", () => {
        const resumen = calcularResumenCarrito([
            { id: 1, nombre: "Polera", talla: "M", cantidad: 2, precio: 10000, descuento: 10 },
            { id: 2, nombre: "Gorro", cantidad: 1, precio: 5990 },
        ]);

        expect(resumen.unidades).toBe(3);
        expect(resumen.lineas[0].precioUnitario).toBe(9000);
        expect(resumen.lineas[0].subtotal).toBe(18000);
        expect(resumen.total).toBe(23990);
    });

    it("devuelve un resumen vacío si el carrito no es una lista", () => {
        expect(calcularResumenCarrito(null)).toEqual({ lineas: [], unidades: 0, total: 0 });
    });
});
