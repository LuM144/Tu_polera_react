import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logout } from "./authService";

describe("logout", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
            status: 204,
            ok: true,
            json: vi.fn(),
        }));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("revoca el refresh token y limpia la sesión local", async () => {
        localStorage.setItem("usuarioActual", JSON.stringify({ id: 2 }));
        localStorage.setItem("tokens", JSON.stringify({
            accessToken: "access-1",
            refreshToken: "refresh-1",
        }));

        await logout();

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/v1/auth/logout"),
            expect.objectContaining({
                method: "POST",
                body: JSON.stringify({ refreshToken: "refresh-1" }),
            })
        );
        expect(localStorage.getItem("usuarioActual")).toBeNull();
        expect(localStorage.getItem("tokens")).toBeNull();
    });
});