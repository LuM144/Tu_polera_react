import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, it, expect } from 'vitest';
vi.mock('../../services/regionesService', () => ({
  listarRegiones: () => Promise.resolve([{ id: 13, nombre: 'Metropolitana' }, { id: 5, nombre: 'Valparaíso' }]),
  listarComunas: (id) => Promise.resolve(id === '13' ? [{ id: 1, nombre: 'Providencia' }] : [{ id: 2, nombre: 'Viña del Mar' }]),
}));
vi.mock('./MapaDireccion', () => ({ default: ({ alSeleccionar }) => <button type="button" onClick={() => alSeleccionar({ latitud: -33.4, longitud: -70.6 })}>mapa</button> }));
import SelectorDireccion from './SelectorDireccion';
it('pide region y luego comuna como listas', async () => {
  const u = userEvent.setup(); const alSeleccionar = vi.fn();
  render(<SelectorDireccion destino={null} alSeleccionar={alSeleccionar} alLimpiar={() => {}} />);
  const comuna = screen.getByLabelText('Comuna');
  expect(comuna).toBeDisabled();
  await waitFor(() => expect(screen.getByRole('option', { name: 'Metropolitana' })).toBeInTheDocument());
  await u.selectOptions(screen.getByLabelText('Región'), '13');
  await waitFor(() => expect(screen.getByRole('option', { name: 'Providencia' })).toBeInTheDocument());
  await u.selectOptions(comuna, '1');
  await u.type(screen.getByLabelText('Calle'), 'Av Providencia');
  await u.type(screen.getByLabelText('Número'), '1234');
  await u.click(screen.getByText('mapa'));
  await u.click(document.querySelector('button[type=submit]'));
  expect(alSeleccionar).toHaveBeenCalledWith(expect.objectContaining({ comuna: 'Providencia', region: 'Metropolitana', idComuna: 1, idRegion: 13 }));
  await u.selectOptions(screen.getByLabelText('Región'), '5');
});
