import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/**
 * Configuración de Firebase. En el código solo van los NOMBRES de las
 * variables de entorno (`VITE_FIREBASE_*`); los valores se ponen en
 * Vercel (Preview y Production) al conectar el proyecto
 * `app2-pedidos-entregas`. Sin variables, la app sigue funcionando
 * en modo local (localStorage) para poder probarla antes de conectar.
 */
export const NOMBRES_VARIABLES_FIREBASE = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export function hayFirebaseConfigurado(): boolean {
  return NOMBRES_VARIABLES_FIREBASE.every((nombre) => {
    const valor = import.meta.env[nombre];
    return typeof valor === 'string' && valor.length > 0;
  });
}

export interface InstanciaFirebase {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let instancia: InstanciaFirebase | undefined;

/**
 * Inicializa Firebase una sola vez (perezoso: no se toca Firebase
 * hasta que algo lo pide). Sin variables, lanza un error claro en
 * vez de inicializar con valores vacíos.
 */
export function obtenerFirebase(): InstanciaFirebase {
  if (instancia !== undefined) {
    return instancia;
  }
  if (!hayFirebaseConfigurado()) {
    throw new Error(
      'Firebase no está configurado todavía; la app sigue en modo local.'
    );
  }
  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  });
  instancia = { app, auth: getAuth(app), db: getFirestore(app) };
  return instancia;
}
