import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { observarSesion } from './auth';
import { useSesion } from './useSesion';

vi.mock('./auth', () => ({
  observarSesion: vi.fn(),
}));

describe('useSesion — estado de la sesión', () => {
  test('empieza cargando y luego muestra la sesión', () => {
    let listener:
      | ((usuario: { correo?: string; nombre?: string; uid: string } | null) => void)
      | undefined;
    vi.mocked(observarSesion).mockImplementation((cb) => {
      listener = cb as (
        usuario: { correo?: string; nombre?: string; uid: string } | null
      ) => void;
      return () => {};
    });
    const { result } = renderHook(() => useSesion());
    expect(result.current.estado).toBe('cargando');
    act(() => {
      listener?.({ correo: 'a@b.mx', nombre: 'A', uid: 'uid-9' });
    });
    expect(result.current).toEqual({
      estado: 'sesion',
      usuario: { correo: 'a@b.mx', nombre: 'A', uid: 'uid-9' },
    });
  });

  test('sin usuario queda sin-sesion y se cancela al desmontar', () => {
    const cancelar = vi.fn();
    vi.mocked(observarSesion).mockImplementation((cb) => {
      (cb as (usuario: null) => void)(null);
      return cancelar;
    });
    const { result, unmount } = renderHook(() => useSesion());
    expect(result.current.estado).toBe('sin-sesion');
    unmount();
    expect(cancelar).toHaveBeenCalled();
  });
});
