import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { reiniciarFirestoreFake } from './test-helpers/firestoreFake';
import App from './App';

vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(() => ({})),
}));

vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  getAuth: vi.fn(() => ({})),
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('firebase/firestore', async () => {
  const fake = await import('./test-helpers/firestoreFake');
  return fake.moduloFirestoreFake;
});

const VARIABLES = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

type ListenerSesion = (usuario: unknown) => void;

function obtenerListener(): ListenerSesion {
  const llamadas = vi.mocked(onAuthStateChanged).mock.calls;
  const ultima = llamadas[llamadas.length - 1];
  if (ultima === undefined) {
    throw new Error('onAuthStateChanged no fue llamado.');
  }
  return ultima[1] as ListenerSesion;
}

function usuarioGoogle(uid = 'uid-firebase-1') {
  return {
    displayName: 'Dueña Demo',
    email: 'duena@ejemplo.mx',
    uid,
  };
}

describe('App — login con Google y Firestore', () => {
  beforeEach(() => {
    reiniciarFirestoreFake();
    window.localStorage.clear();
    for (const nombre of VARIABLES) {
      vi.stubEnv(nombre, `valor-${nombre}`);
    }
    vi.mocked(onAuthStateChanged).mockImplementation(() => () => {});
    vi.mocked(signInWithPopup).mockResolvedValue({
      user: usuarioGoogle(),
    } as unknown as Awaited<ReturnType<typeof signInWithPopup>>);
    vi.mocked(signOut).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('mientras Firebase responde no muestra ni login ni datos', () => {
    render(<App />);
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(screen.queryByTestId('inicio-sesion')).not.toBeInTheDocument();
    expect(screen.queryByText('María López')).not.toBeInTheDocument();
  });

  test('sin sesión muestra la puerta de login y no los datos', async () => {
    render(<App />);
    act(() => {
      obtenerListener()(null);
    });
    expect(await screen.findByTestId('inicio-sesion')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Entrar con Google/ })
    ).toBeInTheDocument();
    expect(screen.queryByText('María López')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Entregas' })
    ).not.toBeInTheDocument();
  });

  test('al entrar con Google siembra el negocio y muestra los números exactos', async () => {
    const user = userEvent.setup();
    render(<App />);
    act(() => {
      obtenerListener()(null);
    });
    await user.click(
      await screen.findByRole('button', { name: /Entrar con Google/ })
    );
    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    act(() => {
      obtenerListener()(usuarioGoogle());
    });

    expect(await screen.findByText('María López')).toBeInTheDocument();
    expect(screen.getByText(/Sesión: Dueña Demo/)).toBeInTheDocument();
    expect(screen.getByText('#001')).toBeInTheDocument();
    expect(screen.getByText('$230.00')).toBeInTheDocument();
    expect(screen.getByText('#004')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Entregas' }));
    expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$0.00');
    await user.click(
      screen.getByRole('button', {
        name: 'Marcar entregado pedido de Ana Torres',
      })
    );
    const dialogo = screen.getByRole('dialog');
    await user.click(
      within(dialogo).getByRole('button', { name: 'Confirmar entrega' })
    );
    expect(await screen.findByTestId('total-cobrado-hoy')).toHaveTextContent(
      '$330.00'
    );
  });

  test('otra cuenta ve su propio negocio, no el de la primera', async () => {
    render(<App />);
    act(() => {
      obtenerListener()(usuarioGoogle('uid-uno'));
    });
    expect(await screen.findByText('María López')).toBeInTheDocument();

    act(() => {
      obtenerListener()(null);
    });
    expect(await screen.findByTestId('inicio-sesion')).toBeInTheDocument();
    expect(screen.queryByText('María López')).not.toBeInTheDocument();

    act(() => {
      obtenerListener()(usuarioGoogle('uid-dos'));
    });
    // Negocio nuevo: arranca con su semilla, cobrado en $0.
    expect(await screen.findByText('María López')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Entregas' }));
    expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$0.00');
  });

  test('Salir cierra la sesión y vuelve a la puerta', async () => {
    const user = userEvent.setup();
    render(<App />);
    act(() => {
      obtenerListener()(usuarioGoogle());
    });
    expect(await screen.findByText('María López')).toBeInTheDocument();
    await user.click(screen.getByTestId('sesion-salir'));
    expect(signOut).toHaveBeenCalledTimes(1);
    act(() => {
      obtenerListener()(null);
    });
    expect(await screen.findByTestId('inicio-sesion')).toBeInTheDocument();
    expect(screen.queryByText('María López')).not.toBeInTheDocument();
  });
});
