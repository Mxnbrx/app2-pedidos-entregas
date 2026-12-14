import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { InicioSesion } from './InicioSesion';

describe('InicioSesion — pantalla de entrada con Google', () => {
  test('muestra la puerta y el botón Entrar con Google', () => {
    render(<InicioSesion onEntrar={vi.fn()} />);
    expect(
      screen.getByRole('heading', { name: 'Entra a tu negocio' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Entrar con Google/ })
    ).toBeInTheDocument();
    expect(screen.getByTestId('inicio-sesion')).toBeInTheDocument();
    expect(screen.getByText('App 2 — Pedidos y Entregas')).toBeInTheDocument();
  });

  test('al entrar llama a onEntrar y deshabilita el botón', async () => {
    const user = userEvent.setup();
    let resolver: (() => void) | undefined;
    const onEntrar = vi.fn(
      () => new Promise<void>((r) => (resolver = r))
    );
    render(<InicioSesion onEntrar={onEntrar} />);
    const boton = screen.getByRole('button', { name: /Entrar con Google/ });
    await user.click(boton);
    expect(onEntrar).toHaveBeenCalledTimes(1);
    expect(boton).toBeDisabled();
    resolver?.();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Entrar con Google/ })
      ).not.toBeDisabled()
    );
  });

  test('si entrar falla muestra el mensaje y no se queda bloqueado', async () => {
    const user = userEvent.setup();
    const onEntrar = vi.fn().mockRejectedValue(new Error('Se cerró la ventana.'));
    render(<InicioSesion onEntrar={onEntrar} />);
    await user.click(screen.getByRole('button', { name: /Entrar con Google/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Se cerró la ventana.'
    );
    expect(
      screen.getByRole('button', { name: /Entrar con Google/ })
    ).not.toBeDisabled();
  });
});
