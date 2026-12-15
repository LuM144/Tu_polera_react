import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext.jsx";
import RutaProtegida from "./RutaProtegida";

function renderPanel() {
    return render(
        <MemoryRouter initialEntries={["/admin"]}>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<p>Iniciar sesión requerido</p>} />
                    <Route path="/usuario" element={<p>Cuenta cliente</p>} />
                    <Route element={<RutaProtegida roles={["administrador"]} />}>
                        <Route path="/admin" element={<p>Panel privado</p>} />
                    </Route>
                </Routes>
            </AuthProvider>
        </MemoryRouter>
    );
}

function respuestaPerfil(rol) {
    return {
        status: 200,
        ok: true,
        json: vi.fn().mockResolvedValue({
            id: 8,
            nombre: "Usuario",
            apellidos: "Prueba",
            correo: "usuario@example.com",
            run: "12345678-5",
            rol,
            activo: true,
        }),
    };
}

describe("RutaProtegida", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal("fetch", vi.fn());
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("redirige a login si no existe una sesión", async () => {
        renderPanel();

        expect(await screen.findByText("Iniciar sesión requerido")).toBeInTheDocument();
        expect(fetch).not.toHaveBeenCalled();
    });

    it("redirige a cuenta cuando el perfil autenticado no tiene rol administrador", async () => {
        localStorage.setItem("tokens", JSON.stringify({ accessToken: "token-cliente" }));
        fetch.mockResolvedValue(respuestaPerfil("CLIENTE"));

        renderPanel();

        expect(await screen.findByText("Cuenta cliente")).toBeInTheDocument();
        expect(screen.queryByText("Panel privado")).not.toBeInTheDocument();
    });

    it("permite entrar cuando el backend confirma el rol administrador", async () => {
        localStorage.setItem("tokens", JSON.stringify({ accessToken: "token-admin" }));
        fetch.mockResolvedValue(respuestaPerfil("ADMINISTRADOR"));

        renderPanel();

        expect(await screen.findByText("Panel privado")).toBeInTheDocument();
    });
});