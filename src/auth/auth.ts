import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { hayFirebaseConfigurado, obtenerFirebase } from '../data/firebase';

/**
 * Sesión mínima que la UI necesita: el UID es el negocioId
 * (datos en `negocios/{negocioId}/pedidos`) y el nombre/correo
 * solo se muestran.
 */
export interface SesionUsuario {
  correo?: string;
  nombre?: string;
  uid: string;
}

function aSesion(usuario: User): SesionUsuario {
  return {
    correo: usuario.email ?? undefined,
    nombre: usuario.displayName ?? undefined,
    uid: usuario.uid,
  };
}

/**
 * Suscribe a los cambios de sesión. Sin Firebase configurado no hay
 * sesión posible: avisa `null` una vez y devuelve un cancelar vacío,
 * para que la app siga funcionando en modo local.
 */
export function observarSesion(
  cb: (sesion: SesionUsuario | null) => void
): () => void {
  if (!hayFirebaseConfigurado()) {
    cb(null);
    return () => {};
  }
  const { auth } = obtenerFirebase();
  return onAuthStateChanged(auth, (usuario) =>
    cb(usuario === null ? null : aSesion(usuario))
  );
}

/** Entrada con cuenta de Google (misma decisión que App 1). */
export async function entrarConGoogle(): Promise<SesionUsuario> {
  if (!hayFirebaseConfigurado()) {
    throw new Error('El acceso con Google no está disponible todavía.');
  }
  const { auth } = obtenerFirebase();
  try {
    const resultado = await signInWithPopup(auth, new GoogleAuthProvider());
    return aSesion(resultado.user);
  } catch (e) {
    throw new Error(mensajeErrorLogin(e));
  }
}

export async function salirDeSesion(): Promise<void> {
  if (!hayFirebaseConfigurado()) {
    return;
  }
  await signOut(obtenerFirebase().auth);
}

/** Errores de Auth en palabras de la persona, no códigos de Firebase. */
function mensajeErrorLogin(error: unknown): string {
  const codigo = (error as { code?: unknown })?.code;
  if (codigo === 'auth/popup-closed-by-user') {
    return 'Se cerró la ventana de Google antes de entrar.';
  }
  if (codigo === 'auth/cancelled-popup-request') {
    return 'Se abrió otra ventana de Google; entra de nuevo.';
  }
  if (codigo === 'auth/unauthorized-domain') {
    return 'Este dominio no está autorizado para entrar. Abre la app desde su enlace oficial.';
  }
  if (codigo === 'auth/operation-not-allowed') {
    return 'El acceso con Google no está disponible todavía. Inténtalo de nuevo más tarde.';
  }
  if (codigo === 'auth/popup-blocked') {
    return 'El navegador bloqueó la ventana de Google; permite las ventanas emergentes e inténtalo de nuevo.';
  }
  return 'No se pudo entrar con Google. Inténtalo de nuevo.';
}
