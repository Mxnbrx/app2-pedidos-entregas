import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { hayFirebaseConfigurado, obtenerFirebase } from '../data/firebase';
import { entrarConGoogle, observarSesion, salirDeSesion } from './auth';

vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {
    static credential = vi.fn();
  },
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../data/firebase', () => ({
  hayFirebaseConfigurado: vi.fn(),
  obtenerFirebase: vi.fn(),
}));

const authFalso = { uid: 'app-falsa' };

function usuarioGoogle(uid: string) {
  return {
    displayName: 'Dueña Demo',
    email: 'duena@ejemplo.mx',
    uid,
  };
}

describe('auth — sesión con Google', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(obtenerFirebase).mockReturnValue({
      app: {},
      auth: authFalso,
      db: {},
    } as unknown as ReturnType<typeof obtenerFirebase>);
  });

  test('sin Firebase configurado la sesión es nula sin suscribirse', () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(false);
    const cb = vi.fn();
    const cancelar = observarSesion(cb);
    expect(cb).toHaveBeenCalledWith(null);
    expect(onAuthStateChanged).not.toHaveBeenCalled();
    expect(cancelar).toBeTypeOf('function');
    cancelar();
  });

  test('configurado suscribe y traduce el usuario', () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(true);
    const cb = vi.fn();
    const cancelar = vi.fn();
    vi.mocked(onAuthStateChanged).mockReturnValue(cancelar);
    const quitar = observarSesion(cb);
    expect(onAuthStateChanged).toHaveBeenCalledWith(
      authFalso,
      expect.any(Function)
    );
    const listener = vi.mocked(onAuthStateChanged).mock.calls[0]?.[1] as (
      usuario: unknown
    ) => void;
    listener(usuarioGoogle('uid-1'));
    expect(cb).toHaveBeenCalledWith({
      correo: 'duena@ejemplo.mx',
      nombre: 'Dueña Demo',
      uid: 'uid-1',
    });
    listener(null);
    expect(cb).toHaveBeenCalledWith(null);
    expect(quitar).toBe(cancelar);
  });

  test('entrar sin Firebase configurado rechaza con mensaje claro', async () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(false);
    await expect(entrarConGoogle()).rejects.toThrow(
      'El acceso con Google no está disponible todavía'
    );
    expect(signInWithPopup).not.toHaveBeenCalled();
  });

  test('entrar con Google devuelve la sesión', async () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(true);
    vi.mocked(signInWithPopup).mockResolvedValue({
      user: usuarioGoogle('uid-2'),
    } as unknown as Awaited<ReturnType<typeof signInWithPopup>>);
    const sesion = await entrarConGoogle();
    expect(sesion).toEqual({
      correo: 'duena@ejemplo.mx',
      nombre: 'Dueña Demo',
      uid: 'uid-2',
    });
    expect(signInWithPopup).toHaveBeenCalledWith(
      authFalso,
      expect.any(GoogleAuthProvider)
    );
  });

  test('ventana cerrada explica que se cerró antes de entrar', async () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(true);
    const error = new Error('popup closed');
    (error as { code?: string }).code = 'auth/popup-closed-by-user';
    vi.mocked(signInWithPopup).mockRejectedValue(error);
    await expect(entrarConGoogle()).rejects.toThrow(
      'Se cerró la ventana de Google antes de entrar.'
    );
  });

  test('dominio no autorizado explica la solución', async () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(true);
    const error = new Error('unauthorized domain');
    (error as { code?: string }).code = 'auth/unauthorized-domain';
    vi.mocked(signInWithPopup).mockRejectedValue(error);
    await expect(entrarConGoogle()).rejects.toThrow(
      'Este dominio no está autorizado para entrar'
    );
  });

  test('salir cierra la sesión', async () => {
    vi.mocked(hayFirebaseConfigurado).mockReturnValue(true);
    vi.mocked(signOut).mockResolvedValue(undefined);
    await salirDeSesion();
    expect(signOut).toHaveBeenCalledWith(authFalso);
  });
});
