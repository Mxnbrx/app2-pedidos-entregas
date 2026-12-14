import { useState } from 'react';
import {
  ESTADOS_PEDIDO,
  formatearFechaEntrega,
  formatearMoneda,
  formatearNumeroPedido,
  obtenerAyerLocalISO,
  obtenerFechaLocalISO,
  type EstadoPedido,
  type Pedido,
} from '../domain/pedidos';
import { ChipEstado } from './ChipEstado';
import { IconoMas } from './Iconos';

type FiltroPedido = 'Todos' | EstadoPedido;

const FILTROS: ReadonlyArray<FiltroPedido> = ['Todos', ...ESTADOS_PEDIDO];

interface VistaPedidosProps {
  pedidos: ReadonlyArray<Pedido>;
  onNuevoPedido: () => void;
  onVerPedido: (id: string) => void;
}

export function VistaPedidos({
  pedidos,
  onNuevoPedido,
  onVerPedido,
}: VistaPedidosProps) {
  const [filtroActivo, setFiltroActivo] = useState<FiltroPedido>('Todos');

  const hoy = obtenerFechaLocalISO();
  const ayer = obtenerAyerLocalISO();

  const conteoPendientes = pedidos.filter(
    (pedido) => pedido.estado === 'Pendiente'
  ).length;

  const pedidosOrdenados = pedidos.slice().sort((a, b) => {
    const cmpFecha = b.fechaEntrega.localeCompare(a.fechaEntrega);
    if (cmpFecha !== 0) {
      return cmpFecha;
    }
    return a.numero - b.numero;
  });

  const pedidosFiltrados =
    filtroActivo === 'Todos'
      ? pedidosOrdenados
      : pedidosOrdenados.filter((pedido) => pedido.estado === filtroActivo);

  return (
    <section aria-labelledby="titulo-pedidos" className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1
            id="titulo-pedidos"
            className="text-2xl font-bold tracking-tight text-[#1C1F1C]"
          >
            Pedidos
          </h1>
          <p className="text-sm text-[#4B554B] mt-0.5">
            {conteoPendientes}{' '}
            {conteoPendientes === 1 ? 'pendiente' : 'pendientes'}
          </p>
        </div>

        <button
          type="button"
          onClick={onNuevoPedido}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <IconoMas className="w-4 h-4" />
          <span>Nuevo pedido</span>
        </button>
      </header>

      <div
        role="group"
        aria-label="Filtrar pedidos por estado"
        className="flex flex-wrap gap-2"
      >
        {FILTROS.map((filtro) => {
          const activo = filtroActivo === filtro;
          return (
            <button
              key={filtro}
              type="button"
              onClick={() => setFiltroActivo(filtro)}
              aria-pressed={activo}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                activo
                  ? 'bg-[#166534] text-white border-[#166534]'
                  : 'bg-white text-[#1C1F1C] border-stone-200 hover:bg-stone-50'
              }`}
            >
              {filtro}
            </button>
          );
        })}
      </div>

      {pedidosFiltrados.length === 0 ? (
        <div className="bg-white rounded-xl p-6 border border-stone-200 text-center">
          <p className="text-sm text-[#4B554B]">
            No hay pedidos con estado {filtroActivo}.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {pedidosFiltrados.map((pedido) => {
            const numeroTexto = formatearNumeroPedido(pedido.numero);
            return (
              <li
                key={pedido.id}
                className="bg-white rounded-xl p-4 border border-stone-200 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#4B554B]">
                        {numeroTexto}
                      </span>
                      <span className="text-base font-semibold text-[#1C1F1C] truncate">
                        {pedido.cliente}
                      </span>
                    </div>
                    <p className="text-sm text-[#4B554B] mt-1">
                      {formatearFechaEntrega(pedido.fechaEntrega, hoy, ayer)} ·{' '}
                      {pedido.horaEntrega || 'Sin hora'}
                    </p>
                  </div>

                  <ChipEstado estado={pedido.estado} />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-100">
                  <span className="monto-dinero text-lg text-[#1C1F1C]">
                    {formatearMoneda(pedido.total)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onVerPedido(pedido.id)}
                    aria-label={`Ver pedido ${numeroTexto} de ${pedido.cliente}`}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Ver
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
