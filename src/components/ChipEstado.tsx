import type { EstadoPedido } from '../domain/pedidos';

interface ChipEstadoProps {
  estado: EstadoPedido;
}

const ESTILOS_ESTADO: Record<EstadoPedido, string> = {
  Pendiente: 'bg-amber-50 text-amber-900 border-amber-300',
  Preparando: 'bg-sky-50 text-sky-900 border-sky-300',
  'En camino': 'bg-indigo-50 text-indigo-900 border-indigo-300',
  Entregado: 'bg-green-50 text-[#166534] border-green-300',
  Cancelado: 'bg-red-50 text-[#B91C1C] border-red-300',
};

export function ChipEstado({ estado }: ChipEstadoProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${ESTILOS_ESTADO[estado]}`}
    >
      {estado}
    </span>
  );
}
