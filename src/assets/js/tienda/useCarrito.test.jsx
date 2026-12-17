import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../../../auth/AuthContext.js";
import useCarrito from "./useCarrito";

function responderProducto(stock) {
    return {
        ok: true,
        json: vi.fn().mockResolvedValue({
            id: 99001,
            nombre: "Polera API",
            tallas: { M: { stock, medidas: {} } },
        }),
    };
}

function crearWrapper(usuario) {
    return function Wrapper({ children }) {
        return (
            <MemoryRouter>
                <AuthContext.Provider value={{ usuario }}>
                    {children}
                </AuthContext.Provider>
            </MemoryRouter>
        );
    };
}

describe("useCarrito stock remoto", () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("carrito", JSON.stringify([{
            id: 99001,
            nombre: "Polera API",
            talla: "M",
            cantidad: 1,
            precio: 12000,
        }]));
        vi.stubGlobal("fetch", vi.fn());
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("permite aumentar un producto API que no está en el catálogo local", async () => {
        fetch.mockResolvedValue(responderProducto(5));
        const { result } = renderHook(() => useCarrito(), {
            wrapper: crearWrapper({ id: 8, nombre: "Cliente", rol: "cliente" }),
        });

        await act(async () => {
            await result.current.sumarCantidad(0);
        });

        expect(JSON.parse(localStorage.getItem("carrito"))[0].cantidad).toBe(2);
        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/productos/99001"),
            expect.objectContaining({ method: "GET" })
        );
    });

    it("no aumenta la cantidad si el stock remoto ya se agotó", async () => {
        fetch.mockResolvedValue(responderProducto(1));
        const { result } = renderHook(() => useCarrito(), {
            wrapper: crearWrapper({ id: 8, nombre: "Cliente", rol: "cliente" }),
        });

        await act(async () => {
            await result.current.sumarCantidad(0);
        });

        expect(JSON.parse(localStorage.getItem("carrito"))[0].cantidad).toBe(1);
        expect(result.current.mensaje).toContain("Solo hay 1 unidad");
    });
});
