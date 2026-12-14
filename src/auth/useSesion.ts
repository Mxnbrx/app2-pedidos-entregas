import { useEffect, useState } from 'react';
import { observarSesion, type SesionUsuario } from './auth';

export type EstadoSesion =
  | { estado: 'cargando' }
  | { estado: 'sin-sesion' }
  | { estado: 'sesion'; usuario: SesionUsuario };

/** Sesión actual: cargando mientras Firebase responde, luego entra o no. */
export function useSesion(): EstadoSesion {
  const [sesion, setSesion] = useState<EstadoSesion>({ estado: 'cargando' });

  useEffect(() => {
    const cancelar = observarSesion((usuario) => {
      setSesion(
        usuario === null
          ? { estado: 'sin-sesion' }
          : { estado: 'sesion', usuario }
      );
    });
    return cancelar;
  }, []);

  return sesion;
}
