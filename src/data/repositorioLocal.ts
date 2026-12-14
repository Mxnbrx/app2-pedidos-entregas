import {
  cambiarEstado,
  crearPedido,
  crearPedidosSemilla,
  type EstadoPedido,
  type MetodoPago,
  type NuevoPedidoInput,
  type Pedido,
} from '../domain/pedidos';
import type { RepositorioPedidos } from './repositorio';
import { esPedidoValido } from './validarPedidoGuardado';

export const CLAVE_STORAGE_PEDIDOS = 'app2:pedidos:v1';
// Si lo guardado no se puede leer, el contenido original queda aquí antes de
// resembrar, para no perder datos del negocio en silencio.
export const CLAVE_RESPALDO_CORRUPTO = 'app2:pedidos:v1:respaldo-corrupto';

/**
 * Repositorio local detrás de la misma interfaz asíncrona que
 * Firestore: la app funciona igual sin Firebase configurado. En
 * local hay un solo negocio de demostración, así que `negocioId`
 * se acepta por la interfaz pero no filtra nada.
 */
export class RepositorioLocal implements RepositorioPedidos {
  async listarPedidos(_negocioId: string): Promise<Pedido[]> {
    return cargarPedidos().sort((a, b) => a.numero - b.numero);
  }

  async crearPedido(
    input: NuevoPedidoInput,
    _negocioId: string
  ): Promise<Pedido> {
    const existentes = cargarPedidos();
    const nuevo = crearPedido(input, existentes);
    guardarPedidos([...existentes, nuevo]);
    return nuevo;
  }

  async cambiarEstadoPedido(
    id: string,
    estadoNuevo: EstadoPedido,
    _negocioId: string,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ): Promise<Pedido> {
    const existentes = cargarPedidos();
    const actual = existentes.find((pedido) => pedido.id === id);
    if (actual === undefined) {
      throw new Error('No se encontró el pedido.');
    }
    const actualizado = cambiarEstado(actual, estadoNuevo, opciones);
    guardarPedidos(
      existentes.map((pedido) => (pedido.id === id ? actualizado : pedido))
    );
    return actualizado;
  }
}

function respaldarCorrupto(raw: string): void {
  try {
    window.localStorage.setItem(CLAVE_RESPALDO_CORRUPTO, raw);
  } catch {
    // Sin espacio para el respaldo: se sigue con la semilla, como antes.
  }
}

function cargarPedidos(): Pedido[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CLAVE_STORAGE_PEDIDOS);
    if (raw === null) {
      const semilla = crearPedidosSemilla();
      guardarPedidos(semilla);
      return semilla;
    }

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(esPedidoValido)) {
      return parsed;
    }

    respaldarCorrupto(raw);
    const semilla = crearPedidosSemilla();
    guardarPedidos(semilla);
    return semilla;
  } catch {
    if (raw !== null) {
      respaldarCorrupto(raw);
    }
    return crearPedidosSemilla();
  }
}

function guardarPedidos(pedidos: ReadonlyArray<Pedido>): void {
  try {
    window.localStorage.setItem(CLAVE_STORAGE_PEDIDOS, JSON.stringify(pedidos));
  } catch {
    // Ignorar error de cuota de almacenamiento si está restringido
  }
}
