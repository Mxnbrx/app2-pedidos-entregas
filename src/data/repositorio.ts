import type {
  EstadoPedido,
  MetodoPago,
  NuevoPedidoInput,
  Pedido,
} from '../domain/pedidos';

/**
 * Interfaz del repositorio de pedidos. La UI solo conoce esta
 * interfaz, así que cambiar de localStorage a Firestore es cambiar
 * la implementación sin tocar las pantallas. Todo va filtrado por
 * negocioId (aislamiento por negocio; con Firebase es el UID del
 * usuario autenticado).
 *
 * Los métodos son asíncronos porque Firestore es remoto: una lectura
 * o una escritura no se pueden devolver al instante. El repositorio
 * local implementa la misma interfaz (resuelve al momento) para que
 * la app siga funcionando sin Firebase configurado.
 */
export interface RepositorioPedidos {
  /** Todos los pedidos del negocio, ordenados por número. */
  listarPedidos(negocioId: string): Promise<Pedido[]>;
  /**
   * Crea un pedido validado con el dominio; el número es el mayor
   * existente + 1 (cancelar no libera número).
   */
  crearPedido(input: NuevoPedidoInput, negocioId: string): Promise<Pedido>;
  /**
   * Cambia el estado aplicando las reglas del dominio (solo avanza,
   * Entregado/Cancelado no cambian). Al entregar cobrando, `opciones`
   * guarda el método como método de pago y pone pagado en sí.
   */
  cambiarEstadoPedido(
    id: string,
    estadoNuevo: EstadoPedido,
    negocioId: string,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ): Promise<Pedido>;
}
