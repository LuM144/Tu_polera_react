import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Registro from "./Registro";
import { registrar } from "../../services/authService";

vi.mock("../../components/tienda/NavbarTienda", () => ({ default: () => null }));
vi.mock("../../components/tienda/FooterTienda", () => ({ default: () => null }));
vi.mock("../../services/authService", () => ({ registrar: vi.fn() }));
vi.mock("../../assets/js/tienda/useRegionesComunas", () => ({
    default: () => ({
        regiones: [{ id: 13, nombre: "Metropolitana" }],
        comunas: [{ id: 101, nombre: "Santiago" }],
        errorRegiones: ""
    })
}));

function renderRegistro() {
    return render(
        <MemoryRouter>
            <Registro />
        </MemoryRouter>
    );
}

async function completarFormulario(usuario, cambios = {}) {
    const datos = {
        nombre: "Ana Pérez",
        correo: "ana@gmail.com",
        rut: "123456785",
        password: "secreta1",
        confirmar: "secreta1",
        ...cambios
    };

    await usuario.type(screen.getByLabelText("Nombre completo"), datos.nombre);
    await usuario.type(screen.getByLabelText("Correo electrónico"), datos.correo);
    await usuario.type(screen.getByLabelText("RUT"), datos.rut);
    await usuario.selectOptions(screen.getByLabelText("Región"), "13");
    await usuario.selectOptions(screen.getByLabelText("Comuna"), "101");
    await usuario.type(screen.getByLabelText("Contraseña"), datos.password);
    await usuario.type(screen.getByLabelText("Confirmar contraseña"), datos.confirmar);
    await usuario.click(screen.getByLabelText("Acepto los términos y condiciones."));
}

describe("Registro", () => {
    beforeEach(() => {
        registrar.mockReset();
    });

    it("enlaza la ayuda del RUT y de la contraseña a sus campos", () => {
        renderRegistro();

        expect(screen.getByLabelText("RUT")).toHaveAccessibleDescription(
            "Se agregan los puntos y el guion automáticamente."
        );
        expect(screen.getByLabelText("Contraseña")).toHaveAccessibleDescription(
            "Usa al menos 6 caracteres."
        );
    });

    it("da formato al RUT mientras se escribe", async () => {
        const usuario = userEvent.setup();
        renderRegistro();

        await usuario.type(screen.getByLabelText("RUT"), "123456785");

        expect(screen.getByLabelText("RUT")).toHaveValue("12.345.678-5");
    });

    it("valida todos los campos obligatorios antes de enviar", async () => {
        const usuario = userEvent.setup();
        renderRegistro();

        await usuario.click(screen.getByRole("button", { name: "Crear cuenta" }));

        expect(screen.getByText("El nombre debe tener al menos 3 caracteres.")).toBeInTheDocument();
        expect(screen.getByText("Ingresa tu RUT.")).toBeInTheDocument();
        expect(screen.getByText("Selecciona una región.")).toBeInTheDocument();
        expect(screen.getByText("Debes aceptar los términos y condiciones.")).toBeInTheDocument();
        expect(screen.getByLabelText("Nombre completo")).toHaveFocus();
        expect(registrar).not.toHaveBeenCalled();
    });

    it("rechaza un RUT con dígito verificador incorrecto", async () => {
        const usuario = userEvent.setup();
        renderRegistro();

        await completarFormulario(usuario, { rut: "123456789" });
        await usuario.click(screen.getByRole("button", { name: "Crear cuenta" }));

        expect(screen.getByText("Ingresa un RUT chileno válido.")).toBeInTheDocument();
        expect(screen.getByLabelText("RUT")).toHaveFocus();
        expect(registrar).not.toHaveBeenCalled();
    });

    it("detecta que las contraseñas no coinciden", async () => {
        const usuario = userEvent.setup();
        renderRegistro();

        await completarFormulario(usuario, { confirmar: "otra-clave" });
        await usuario.click(screen.getByRole("button", { name: "Crear cuenta" }));

        expect(screen.getByText("Las contraseñas no coinciden.")).toBeInTheDocument();
        expect(registrar).not.toHaveBeenCalled();
    });

    it("envía al backend los datos normalizados cuando todo es válido", async () => {
        const usuario = userEvent.setup();
        registrar.mockResolvedValue({});
        renderRegistro();

        await completarFormulario(usuario, { correo: "Ana@Gmail.com" });
        await usuario.click(screen.getByRole("button", { name: "Crear cuenta" }));

        expect(registrar).toHaveBeenCalledWith({
            run: "12.345.678-5",
            nombre: "Ana Pérez",
            correo: "ana@gmail.com",
            password: "secreta1",
            idRegion: 13,
            idComuna: 101
        });
    });

    it("muestra el mensaje del servidor cuando el correo ya existe (409)", async () => {
        const usuario = userEvent.setup();
        registrar.mockRejectedValue(
            Object.assign(new Error("El correo ya está registrado."), { status: 409 })
        );
        renderRegistro();

        await completarFormulario(usuario);
        await usuario.click(screen.getByRole("button", { name: "Crear cuenta" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("El correo ya está registrado.");
    });
});
