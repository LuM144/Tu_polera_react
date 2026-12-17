import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Link, Routes, Route, useSearchParams } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SubirAlCambiarRuta from "./SubirAlCambiarRuta";

function Filtros() {
    const [, setParametros] = useSearchParams();
    return (
        <button type="button" onClick={() => setParametros({ categoria: "poleras" })}>
            Filtrar
        </button>
    );
}

function montar() {
    return render(
        <MemoryRouter initialEntries={["/"]}>
            <SubirAlCambiarRuta />
            <Link to="/productos">Ir a productos</Link>
            <Routes>
                <Route path="/" element={<p>Inicio</p>} />
                <Route path="/productos" element={<Filtros />} />
            </Routes>
        </MemoryRouter>
    );
}

describe("SubirAlCambiarRuta", () => {
    beforeEach(() => {
        window.scrollTo = vi.fn();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("sube al inicio al cambiar de ruta", async () => {
        const usuario = userEvent.setup();
        montar();
        window.scrollTo.mockClear();

        await usuario.click(screen.getByRole("link", { name: "Ir a productos" }));

        expect(window.scrollTo).toHaveBeenCalledWith(
            expect.objectContaining({ top: 0 })
        );
    });

    it("no salta cuando solo cambian los filtros (query string)", async () => {
        const usuario = userEvent.setup();
        montar();
        await usuario.click(screen.getByRole("link", { name: "Ir a productos" }));
        window.scrollTo.mockClear();

        await usuario.click(screen.getByRole("button", { name: "Filtrar" }));

        expect(window.scrollTo).not.toHaveBeenCalled();
    });
});
