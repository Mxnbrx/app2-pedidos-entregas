import type {
  CambioEstado,
  EstadoPedido,
  LineaPedido,
  MetodoPago,
  Pedido,
} from '../domain/pedidos';

/**
 * Forma guardada de un pedido (localStorage o documento Firestore).
 * Lo que se lee de fuera no se cree a ciegas: si no tiene esta forma,
 * no es un pedido y quien lee decide qué hacer (respaldo en local,
 * error claro en Firestore), nunca se esconde en silencio.
 */
const ESTADOS_VALIDOS: ReadonlySet<string> = new Set<EstadoPedido>([
  'Pendiente',
  'Preparando',
  'En camino',
  'Entregado',
  'Cancelado',
]);

const METODOS_VALIDOS: ReadonlySet<string> = new Set<MetodoPago>([
  'Efectivo',
  'Tarjeta',
]);

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esLineaValida(valor: unknown): valor is LineaPedido {
  if (!esObjeto(valor)) {
    return false;
  }
  return (
    typeof valor.descripcion === 'string' &&
    typeof valor.cantidad === 'number' &&
    Number.isFinite(valor.cantidad) &&
    typeof valor.precioUnitario === 'number' &&
    Number.isFinite(valor.precioUnitario) &&
    typeof valor.subtotal === 'number' &&
    Number.isFinite(valor.subtotal)
  );
}

function esCambioEstadoValido(valor: unknown): valor is CambioEstado {
  if (!esObjeto(valor)) {
    return false;
  }
  return (
    typeof valor.estado === 'string' &&
    ESTADOS_VALIDOS.has(valor.estado) &&
    typeof valor.fechaHora === 'string'
  );
}

export function esPedidoValido(valor: unknown): valor is Pedido {
  if (!esObjeto(valor)) {
    return false;
  }
  return (
    typeof valor.id === 'string' &&
    typeof valor.numero === 'number' &&
    Number.isInteger(valor.numero) &&
    typeof valor.cliente === 'string' &&
    typeof valor.telefono === 'string' &&
    typeof valor.direccion === 'string' &&
    typeof valor.fechaEntrega === 'string' &&
    typeof valor.horaEntrega === 'string' &&
    Array.isArray(valor.lineas) &&
    valor.lineas.every(esLineaValida) &&
    typeof valor.total === 'number' &&
    Number.isFinite(valor.total) &&
    typeof valor.metodoPago === 'string' &&
    METODOS_VALIDOS.has(valor.metodoPago) &&
    typeof valor.pagado === 'boolean' &&
    typeof valor.repartidor === 'string' &&
    typeof valor.estado === 'string' &&
    ESTADOS_VALIDOS.has(valor.estado) &&
    Array.isArray(valor.historial) &&
    valor.historial.every(esCambioEstadoValido)
  );
}
