import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    actualizarProductoAdmin,
    crearProductoAdmin,
    desactivarProductoAdmin,
    eliminarCategoriaAdmin,
    listarProductosAdmin
} from "./adminCatalogoApi";

function respuesta(status, cuerpo) {
    return {
        status,
        ok: status >= 200 && status < 300,
        json: vi.fn().mockResolvedValue(cuerpo)
    };
}

// Devuelve [url, opciones] de la última llamada a fetch.
function ultimaLlamada() {
    return fetch.mock.calls.at(-1);
}

describe("adminCatalogoApi (CRUD REST de productos y categorías)", () => {
    beforeEach(() => {
        localStorage.setItem(
            "tokens",
            JSON.stringify({ accessToken: "token-admin", refreshToken: "refresh" })
        );
        vi.stubGlobal("fetch", vi.fn());
    });

    afterEach(() => {
        localStorage.clear();
        vi.unstubAllGlobals();
    });

    it("lee la lista con GET y envía el token Bearer", async () => {
        fetch.mockResolvedValue(respuesta(200, [{ id: 1 }]));

        await expect(listarProductosAdmin()).resolves.toEqual([{ id: 1 }]);

        const [url, opciones] = ultimaLlamada();
        expect(url).toContain("/api/v1/productos?incluirInactivos=true");
        expect(opciones.method).toBe("GET");
        expect(opciones.headers.Authorization).toBe("Bearer token-admin");
    });

    it("crea con POST y el producto en el cuerpo JSON", async () => {
        fetch.mockResolvedValue(respuesta(201, { id: 7, nombre: "Polera" }));

        await crearProductoAdmin({ nombre: "Polera" });

        const [url, opciones] = ultimaLlamada();
        expect(url).toMatch(/\/api\/v1\/productos$/);
        expect(opciones.method).toBe("POST");
        expect(opciones.headers["Content-Type"]).toBe("application/json");
        expect(JSON.parse(opciones.body)).toEqual({ nombre: "Polera" });
    });

    it("actualiza con PUT sobre el recurso y codifica el id", async () => {
        fetch.mockResolvedValue(respuesta(200, { id: "a/b" }));

        await actualizarProductoAdmin("a/b", { precio: 9990 });

        const [url, opciones] = ultimaLlamada();
        expect(url).toMatch(/\/api\/v1\/productos\/a%2Fb$/);
        expect(opciones.method).toBe("PUT");
    });

    it("elimina con DELETE y acepta una respuesta 204 sin cuerpo", async () => {
        fetch.mockResolvedValue(respuesta(204));

        await expect(desactivarProductoAdmin(7)).resolves.toBeNull();
        expect(ultimaLlamada()[1].method).toBe("DELETE");

        await eliminarCategoriaAdmin(3);
        expect(ultimaLlamada()[0]).toMatch(/\/api\/v1\/categorias\/3$/);
    });

    it("propaga el mensaje y el código de error del backend", async () => {
        fetch.mockResolvedValue(respuesta(409, { mensaje: "La categoría tiene productos." }));

        await expect(eliminarCategoriaAdmin(3)).rejects.toMatchObject({
            message: "La categoría tiene productos.",
            status: 409
        });
    });
});
