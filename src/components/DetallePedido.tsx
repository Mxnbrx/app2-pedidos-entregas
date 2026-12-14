import { useState } from 'react';
import {
  formatearFechaEntrega,
  formatearFechaHoraHistorial,
  formatearMoneda,
  formatearNumeroPedido,
  obtenerAyerLocalISO,
  obtenerFechaLocalISO,
  type EstadoPedido,
  type MetodoPago,
  type Pedido,
} from '../domain/pedidos';
import { ChipEstado } from './ChipEstado';
import { IconoVolver } from './Iconos';
import {
  ModalConfirmarCancelacion,
  ModalConfirmarPago,
} from './ModalesConfirmacion';

interface DetallePedidoProps {
  pedido: Pedido;
  onVolver: () => void;
  onCambiarEstado: (
    id: string,
    estadoNuevo: EstadoPedido,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ) => Promise<void>;
}

export function DetallePedido({
  pedido,
  onVolver,
  onCambiarEstado,
}: DetallePedidoProps) {
  const [mostrarConfirmacionCancelar, setMostrarConfirmacionCancelar] =
    useState(false);
  const [mostrarModalPago, setMostrarModalPago] = useState(false);

  const hoy = obtenerFechaLocalISO();
  const ayer = obtenerAyerLocalISO();

  const puedeCancelar =
    pedido.estado === 'Pendiente' ||
    pedido.estado === 'Preparando' ||
    pedido.estado === 'En camino';

  async function manejarMarcarEntregado() {
    if (pedido.pagado) {
      await onCambiarEstado(pedido.id, 'Entregado');
    } else {
      setMostrarModalPago(true);
    }
  }

  return (
    <section aria-labelledby="titulo-detalle-pedido" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer"
        >
          <IconoVolver className="w-4 h-4" />
          <span>Volver a Pedidos</span>
        </button>
      </div>

      <header className="bg-white rounded-xl p-4 border border-stone-200 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#4B554B]">
            Pedido {formatearNumeroPedido(pedido.numero)}
          </p>
          <h1
            id="titulo-detalle-pedido"
            className="text-xl font-bold text-[#1C1F1C]"
          >
            {pedido.cliente}
          </h1>
        </div>
        <ChipEstado estado={pedido.estado} />
      </header>

      <div className="bg-white rounded-xl p-4 border border-stone-200 space-y-3">
        <h2 className="text-base font-semibold text-[#1C1F1C]">
          Información de entrega
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-[#4B554B]">Teléfono</dt>
            <dd className="font-medium text-[#1C1F1C]">
              {pedido.telefono || 'No registrado'}
            </dd>
          </div>
          <div>
            <dt className="text-[#4B554B]">Repartidor</dt>
            <dd className="font-medium text-[#1C1F1C]">
              {pedido.repartidor || 'Sin repartidor'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#4B554B]">Dirección de entrega</dt>
            <dd className="font-medium text-[#1C1F1C]">{pedido.direccion}</dd>
          </div>
          <div>
            <dt className="text-[#4B554B]">Fecha y hora de entrega</dt>
            <dd className="font-medium text-[#1C1F1C]">
              {formatearFechaEntrega(pedido.fechaEntrega, hoy, ayer)} ·{' '}
              {pedido.horaEntrega || 'Sin hora'}
            </dd>
          </div>
          <div>
            <dt className="text-[#4B554B]">Pago</dt>
            <dd className="font-medium text-[#1C1F1C]">
              {pedido.metodoPago} · {pedido.pagado ? 'Pagado' : 'Pendiente de pago'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-white rounded-xl p-4 border border-stone-200 space-y-3">
        <h2 className="text-base font-semibold text-[#1C1F1C]">
          Productos del pedido
        </h2>
        <ul className="divide-y divide-stone-200">
          {pedido.lineas.map((linea, indice) => (
            <li
              key={`${linea.descripcion}-${indice}`}
              className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-medium text-[#1C1F1C]">
                  {linea.cantidad} × {linea.descripcion}
                </p>
                <p className="text-xs text-[#4B554B]">
                  {formatearMoneda(linea.precioUnitario)} c/u
                </p>
              </div>
              <span className="font-medium text-[#1C1F1C] whitespace-nowrap">
                {formatearMoneda(linea.subtotal)}
              </span>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
          <span className="text-base font-semibold text-[#1C1F1C]">Total</span>
          <span className="monto-dinero text-2xl text-[#1C1F1C]">
            {formatearMoneda(pedido.total)}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border border-stone-200 space-y-3">
        <h2 className="text-base font-semibold text-[#1C1F1C]">
          Historial de cambios
        </h2>
        <ul className="space-y-2">
          {pedido.historial.map((cambio, indice) => (
            <li
              key={`${cambio.estado}-${cambio.fechaHora}-${indice}`}
              className="flex items-center justify-between gap-2 text-sm py-1.5 border-b border-stone-100 last:border-b-0"
            >
              <span className="font-medium text-[#1C1F1C]">{cambio.estado}</span>
              <span className="text-xs text-[#4B554B]">
                {formatearFechaHoraHistorial(cambio.fechaHora)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {puedeCancelar && (
        <div className="bg-white rounded-xl p-4 border border-stone-200 flex flex-col sm:flex-row gap-2">
          {pedido.estado === 'Pendiente' && (
            <button
              type="button"
              onClick={() => void onCambiarEstado(pedido.id, 'Preparando')}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer"
            >
              Pasar a Preparando
            </button>
          )}

          {pedido.estado === 'Preparando' && (
            <button
              type="button"
              onClick={() => void onCambiarEstado(pedido.id, 'En camino')}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer"
            >
              Pasar a En camino
            </button>
          )}

          {pedido.estado === 'En camino' && (
            <button
              type="button"
              onClick={manejarMarcarEntregado}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer"
            >
              Marcar entregado
            </button>
          )}

          <button
            type="button"
            onClick={() => setMostrarConfirmacionCancelar(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 text-sm font-semibold text-[#B91C1C] hover:bg-red-100 transition-colors cursor-pointer"
          >
            Cancelar pedido
          </button>
        </div>
      )}

      {mostrarConfirmacionCancelar && (
        <ModalConfirmarCancelacion
          pedido={pedido}
          onConfirmar={async () => {
            await onCambiarEstado(pedido.id, 'Cancelado');
            setMostrarConfirmacionCancelar(false);
          }}
          onCerrar={() => setMostrarConfirmacionCancelar(false)}
        />
      )}

      {mostrarModalPago && (
        <ModalConfirmarPago
          pedido={pedido}
          onConfirmar={async (metodoPago) => {
            await onCambiarEstado(pedido.id, 'Entregado', {
              pagado: true,
              metodoPago,
            });
            setMostrarModalPago(false);
          }}
          onCerrar={() => setMostrarModalPago(false)}
        />
      )}
    </section>
  );
}
