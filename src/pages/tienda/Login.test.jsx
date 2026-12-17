import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "../../auth/AuthContext.js";
import Login from "./Login";

// La barra y el pie no son parte de lo que se prueba aquí.
vi.mock("../../components/tienda/NavbarTienda", () => ({ default: () => null }));
vi.mock("../../components/tienda/FooterTienda", () => ({ default: () => null }));

function renderLogin(iniciarSesion) {
    return render(
        <AuthContext.Provider value={{ usuario: null, cargando: false, iniciarSesion }}>
            <MemoryRouter initialEntries={["/login"]}>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/usuario" element={<p>Cuenta del cliente</p>} />
                    <Route path="/admin" element={<p>Panel de administración</p>} />
                </Routes>
            </MemoryRouter>
        </AuthContext.Provider>
    );
}

describe("Login", () => {
    let iniciarSesion;

    beforeEach(() => {
        iniciarSesion = vi.fn();
    });

    it("asocia cada etiqueta a su campo y usa autocompletar", () => {
        renderLogin(iniciarSesion);

        expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("autocomplete", "email");
        expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "current-password");
    });

    it("muestra los errores, marca los campos y enfoca el primero sin llamar al backend", async () => {
        const usuario = userEvent.setup();
        renderLogin(iniciarSesion);

        await usuario.click(screen.getByRole("button", { name: "Iniciar sesión" }));

        const correo = screen.getByLabelText("Correo electrónico");
        expect(screen.getByText("Ingresa tu correo electrónico.")).toBeInTheDocument();
        expect(screen.getByText("Ingresa tu contraseña.")).toBeInTheDocument();
        expect(correo).toHaveAttribute("aria-invalid", "true");
        expect(correo).toHaveAccessibleDescription("Ingresa tu correo electrónico.");
        expect(correo).toHaveFocus();
        expect(iniciarSesion).not.toHaveBeenCalled();
    });

    it("rechaza un correo con formato inválido", async () => {
        const usuario = userEvent.setup();
        renderLogin(iniciarSesion);

        await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@gmail");
        await usuario.type(screen.getByLabelText("Contraseña"), "secreta");
        await usuario.click(screen.getByRole("button", { name: "Iniciar sesión" }));

        expect(screen.getByText("Ingresa un correo electrónico válido.")).toBeInTheDocument();
        expect(iniciarSesion).not.toHaveBeenCalled();
    });

    it("sugiere correos completos mientras se escribe", async () => {
        const usuario = userEvent.setup();
        const { container } = renderLogin(iniciarSesion);

        await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@gm");

        const opciones = container.querySelectorAll("#sugerencias-correo option");
        expect([...opciones].map(opcion => opcion.value)).toEqual(["ana@gmail.com"]);
    });

    it("inicia sesión con datos válidos y lleva al administrador a su panel", async () => {
        const usuario = userEvent.setup();
        iniciarSesion.mockResolvedValue({ rol: "administrador" });
        renderLogin(iniciarSesion);

        await usuario.type(screen.getByLabelText("Correo electrónico"), "  Admin@TuPolera.cl ");
        await usuario.type(screen.getByLabelText("Contraseña"), "secreta");
        await usuario.click(screen.getByRole("button", { name: "Iniciar sesión" }));

        expect(iniciarSesion).toHaveBeenCalledWith("admin@tupolera.cl", "secreta");
        expect(await screen.findByText("Panel de administración")).toBeInTheDocument();
    });

    it("informa credenciales incorrectas cuando el backend responde 401", async () => {
        const usuario = userEvent.setup();
        iniciarSesion.mockRejectedValue(Object.assign(new Error("No autorizado"), { status: 401 }));
        renderLogin(iniciarSesion);

        await usuario.type(screen.getByLabelText("Correo electrónico"), "ana@gmail.com");
        await usuario.type(screen.getByLabelText("Contraseña"), "incorrecta");
        await usuario.click(screen.getByRole("button", { name: "Iniciar sesión" }));

        expect(await screen.findByText("Correo o contraseña incorrectos.")).toBeInTheDocument();
        expect(screen.queryByText("Cuenta del cliente")).not.toBeInTheDocument();
    });
});
