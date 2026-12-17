import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { limpiarNumero, limpiarRut, limpiarTelefono, propsCampoNumerico } from './entradaNumerica';

function Campo({ opciones, type = 'number' }) {
  const [v, setV] = useState('');
  return <label>X<input type={type} value={v} {...propsCampoNumerico(e => setV(e.target.value), opciones)} /></label>;
}

describe('entradaNumerica', () => {
  it('limpia', () => {
    expect(limpiarNumero('-12abc')).toBe('12');
    expect(limpiarNumero('1,5', { decimales: true })).toBe('1.5');
    expect(limpiarNumero('1.2.3', { decimales: true })).toBe('1.23');
    expect(limpiarNumero('-33.4', { decimales: true, negativos: true })).toBe('-33.4');
    expect(limpiarRut('12.345.678-k x')).toBe('12.345.678-K');
    expect(limpiarRut('123456785')).toBe('12.345.678-5');
    expect(limpiarRut('k12k3')).toBe('12-3');
    expect(limpiarRut('1234567890123')).toBe('12.345.678-9');
    expect(limpiarRut('7654321k')).toBe('7.654.321-K');
    expect(limpiarRut('1')).toBe('1');
    expect(limpiarTelefono('+56 9 abc 1234')).toBe('+56 9  1234');
  });
  it('bloquea - y e en numero entero', async () => {
    const u = userEvent.setup(); render(<Campo />);
    const c = screen.getByLabelText('X');
    await u.type(c, '-1e2.5');
    expect(c).toHaveValue(125);
  });
  it('bloquea letras en texto numerico', async () => {
    const u = userEvent.setup(); render(<Campo type="text" />);
    const c = screen.getByLabelText('X');
    await u.type(c, 'ab12-3c');
    expect(c).toHaveValue('123');
  });
  it('permite negativos si se pide', async () => {
    const u = userEvent.setup(); render(<Campo type="text" opciones={{ decimales: true, negativos: true }} />);
    const c = screen.getByLabelText('X');
    await u.type(c, '-33.45x');
    expect(c).toHaveValue('-33.45');
  });
});
import { limpiarNumeroCalle, esNumeroCalleValido } from './entradaNumerica';
describe('numero de calle', () => {
  it('es permisivo sin negativos', () => {
    expect(limpiarNumeroCalle('-1234-b')).toBe('1234-B');
    expect(limpiarNumeroCalle('s/n')).toBe('S/N');
    expect(limpiarNumeroCalle('12#34')).toBe('1234');
    expect(esNumeroCalleValido('S/N')).toBe(true);
    expect(esNumeroCalleValido('1234-B')).toBe(true);
    expect(esNumeroCalleValido('abc')).toBe(false);
  });
});
import { limpiarSoloTexto, esSoloTexto } from './entradaNumerica';
describe('solo texto', () => {
  it('quita numeros y simbolos, deja tildes, ñ, apostrofo y guion', () => {
    expect(limpiarSoloTexto('María José 123!')).toBe('María José ');
    expect(limpiarSoloTexto("O'Higgins")).toBe("O'Higgins");
    expect(limpiarSoloTexto('Llay-Llay#')).toBe('Llay-Llay');
    expect(limpiarSoloTexto('Ñuñoa@2')).toBe('Ñuñoa');
    expect(limpiarSoloTexto('-Ana')).toBe('Ana');
    expect(esSoloTexto('Peña Núñez')).toBe(true);
    expect(esSoloTexto('Ana2')).toBe(false);
  });
});

describe('simbolos en campos de medidas', () => {
  it('no deja escribir simbolos ni espacios en una medida decimal', async () => {
    const u = userEvent.setup(); render(<Campo type="text" opciones={{ decimales: true }} />);
    const c = screen.getByLabelText('X');
    await u.type(c, '!#1@2 %,5$&*()');
    expect(c).toHaveValue('12.5');
  });
  it('no deja pegar simbolos', async () => {
    const u = userEvent.setup(); render(<Campo type="text" opciones={{ decimales: true }} />);
    const c = screen.getByLabelText('X');
    await u.click(c);
    await u.paste('10#');
    expect(c).toHaveValue('');
  });
});
