import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerProductoApi } from "./catalogoApi";

describe("obtenerProductoApi", () => {
    beforeEach(() => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({
                id: 99001,
                nombre: "Polera API",
                tallas: { M: { stock: 5, medidas: {} } },
            }),
        }));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("consulta el producto por ID y devuelve el stock actual del servidor", async () => {
        await expect(obtenerProductoApi(99001)).resolves.toMatchObject({
            id: 99001,
            tallas: { M: { stock: 5 } },
        });
        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/productos/99001"),
            expect.objectContaining({ method: "GET" })
        );
    });

    it("rechaza identificadores vacíos sin hacer una llamada", () => {
        expect(() => obtenerProductoApi("")).toThrow("identificador");
        expect(fetch).not.toHaveBeenCalled();
    });
});
