import { useState } from 'react';

/**
 * Pantalla de entrada (Mostrador): una sola columna, una sola
 * acción principal. Sin sesión no se abre la app ni se ven datos.
 * El error de entrar se muestra en palabras, no con el código
 * de Firebase.
 */
export function InicioSesion({ onEntrar }: { onEntrar: () => Promise<void> }) {
  const [entrando, setEntrando] = useState(false);
  const [error, setError] = useState('');

  async function entrar() {
    if (entrando) {
      return;
    }
    setEntrando(true);
    setError('');
    try {
      await onEntrar();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'No se pudo entrar con Google.'
      );
    } finally {
      setEntrando(false);
    }
  }

  return (
    <div
      className="mx-auto max-w-md space-y-4 rounded-xl p-4"
      data-testid="inicio-sesion"
      style={{
        backgroundColor: '#F8F7F2',
        color: '#1C1F1C',
        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        fontSize: 17,
      }}
    >
      <section className="rounded-xl border border-[#1C1F1C]/15 bg-white p-4 text-center">
        <h2 className="text-3xl font-bold">Entra a tu negocio</h2>
        <p className="mt-2 text-sm text-slate-500">
          Usa tu cuenta de Google. Tus pedidos quedan en tu negocio y solo
          tú los ves.
        </p>
      </section>

      <section className="rounded-xl border border-[#1C1F1C]/15 bg-white p-4">
        <button
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-semibold disabled:opacity-60"
          data-testid="inicio-entrar"
          disabled={entrando}
          onClick={entrar}
          type="button"
        >
          <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
            <path
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              fill="#4285F4"
            />
            <path
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              fill="#34A853"
            />
            <path
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              fill="#FBBC05"
            />
            <path
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
              fill="#EA4335"
            />
          </svg>
          {entrando ? 'Entrando…' : 'Entrar con Google'}
        </button>
        {error.length > 0 && (
          <p
            className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        )}
      </section>

      <p className="text-center text-sm text-slate-500">
        App 2 — Pedidos y Entregas
      </p>
    </div>
  );
}
