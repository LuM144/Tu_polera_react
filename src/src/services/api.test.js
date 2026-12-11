import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

function respuesta(status, datos) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: vi.fn().mockResolvedValue(datos),
  };
}

describe("cliente API autenticado", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adjunta el access token a las solicitudes protegidas", async () => {
    localStorage.setItem("tokens", JSON.stringify({ accessToken: "access-1" }));
    fetch.mockResolvedValue(respuesta(200, { ok: true }));

    await expect(api("/auth/me")).resolves.toEqual({ ok: true });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/auth/me"),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer access-1" }),
      })
    );
  });

  it("rota los tokens y reintenta una solicitud que recibió 401", async () => {
    localStorage.setItem("tokens", JSON.stringify({
      accessToken: "access-expirado",
      refreshToken: "refresh-1",
    }));
    fetch
      .mockResolvedValueOnce(respuesta(401, { message: "Token expirado" }))
      .mockResolvedValueOnce(respuesta(200, {
        accessToken: "access-2",
        refreshToken: "refresh-2",
      }))
      .mockResolvedValueOnce(respuesta(200, { id: 7 }));

    await expect(api("/auth/me")).resolves.toEqual({ id: 7 });

    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer access-expirado");
    expect(fetch.mock.calls[1][0]).toContain("/api/v1/auth/refresh");
    expect(fetch.mock.calls[2][1].headers.Authorization).toBe("Bearer access-2");
    expect(JSON.parse(localStorage.getItem("tokens"))).toEqual({
      accessToken: "access-2",
      refreshToken: "refresh-2",
    });
  });

  it("no intenta refrescar login público", async () => {
    fetch.mockResolvedValue(respuesta(401, { message: "Credenciales inválidas" }));

    await expect(api("/auth/login", {
      metodo: "POST",
      cuerpo: { correo: "cliente@example.com", password: "incorrecta" },
    })).rejects.toMatchObject({ status: 401 });

    expect(fetch).toHaveBeenCalledTimes(1);
  });
});