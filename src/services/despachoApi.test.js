import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarDespacho } from "./despachoApi";

describe("cotizarDespacho", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            status: 200,
            ok: true,
            json: vi.fn().mockResolvedValue({
                direccion: "Av. Providencia 1234, Santiago",
                latitud: -33.4251,
                longitud: -70.6167,
                distanciaKm: 4.2,
                tipoCalculo: "HAVERSINE",
                precio: 3620,
            }),
        }));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("rechaza direcciones sin coordenadas antes de llamar a la API", async () => {
        await expect(cotizarDespacho({ direccion: "Av. Providencia 1234" }))
            .rejects.toThrow("coordenadas válidas");

        expect(fetch).not.toHaveBeenCalled();
    });

    it("envía la dirección y coordenadas al backend y adapta la cotización", async () => {
        localStorage.setItem("tokens", JSON.stringify({ accessToken: "access-1" }));

        await expect(cotizarDespacho({
            direccion: "Av. Providencia 1234, Santiago",
            latitud: "-33.4251",
            longitud: "-70.6167",
        })).resolves.toMatchObject({
            distanciaKm: 4.2,
            tipo: "HAVERSINE",
            precio: 3620,
        });

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/despacho/cotizacion"),
            expect.objectContaining({
                method: "POST",
                headers: expect.objectContaining({ Authorization: "Bearer access-1" }),
                body: JSON.stringify({
                    direccion: "Av. Providencia 1234, Santiago",
                    latitud: -33.4251,
                    longitud: -70.6167,
                }),
            })
        );
    });
});
