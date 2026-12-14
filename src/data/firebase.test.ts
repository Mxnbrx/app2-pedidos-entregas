import { afterEach, describe, expect, test, vi } from 'vitest';
import { hayFirebaseConfigurado } from './firebase';

const VARIABLES = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

describe('firebase — configuración por variables de entorno', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('sin variables no está configurado (modo local)', () => {
    expect(hayFirebaseConfigurado()).toBe(false);
  });

  test('con las seis variables sí está configurado', () => {
    for (const nombre of VARIABLES) {
      vi.stubEnv(nombre, `valor-${nombre}`);
    }
    expect(hayFirebaseConfigurado()).toBe(true);
  });

  test('si falta una variable no está configurado', () => {
    for (const nombre of VARIABLES) {
      vi.stubEnv(nombre, `valor-${nombre}`);
    }
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    expect(hayFirebaseConfigurado()).toBe(false);
  });
});
