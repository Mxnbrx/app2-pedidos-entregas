import { useState } from 'react';
import {
  calcularResumenEntregasHoy,
  formatearFechaLarga,
  formatearMoneda,
  obtenerEntregasDeHoy,
  obtenerFechaLocalISO,
  type MetodoPago,
  type Pedido,
} from '../domain/pedidos';
import { ChipEstado } from './ChipEstado';
import { IconoCheck } from './Iconos';
import { ModalConfirmarPago } from './ModalesConfirmacion';

interface VistaEntregasProps {
  pedidos: ReadonlyArray<Pedido>;
  onMarcarEntregado: (
    id: string,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ) => Promise<void>;
}

export function VistaEntregas({
  pedidos,
  onMarcarEntregado,
}: VistaEntregasProps) {
  const [pedidoPorCobrar, setPedidoPorCobrar] = useState<Pedido | null>(null);

  const hoy = obtenerFechaLocalISO();
  const entregasHoy = obtenerEntregasDeHoy(pedidos, hoy);
  const resumen = calcularResumenEntregasHoy(pedidos, hoy);

  async function manejarClickEntregar(pedido: Pedido) {
    if (pedido.pagado) {
      await onMarcarEntregado(pedido.id);
    } else {
      setPedidoPorCobrar(pedido);
    }
  }

  return (
    <section aria-labelledby="titulo-entregas" className="space-y-4">
      <header>
        <h1
          id="titulo-entregas"
          className="text-2xl font-bold tracking-tight text-[#1C1F1C]"
        >
          Entregas de hoy
        </h1>
        <p className="text-sm text-[#4B554B] mt-0.5">{formatearFechaLarga(hoy)}</p>
      </header>

      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-xl p-4 border border-stone-200 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#4B554B]">
              Pendientes de entregar
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1C1F1C] tabular-nums">
              {resumen.pendientesDeEntregar}
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-stone-200 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#4B554B]">En camino</p>
            <p className="mt-2 text-2xl font-bold text-[#1C1F1C] tabular-nums">
              {resumen.enCamino}
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-stone-200 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#4B554B]">Entregadas</p>
            <p className="mt-2 text-2xl font-bold text-[#166534] tabular-nums">
              {resumen.entregadas}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-stone-200 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#1C1F1C]">
            Total cobrado hoy
          </span>
          <span
            data-testid="total-cobrado-hoy"
            className="monto-dinero text-2xl text-[#166534]"
          >
            {formatearMoneda(resumen.totalCobradoHoy)}
          </span>
        </div>
      </div>

      {entregasHoy.length === 0 ? (
        <div className="bg-white rounded-xl p-6 border border-stone-200 text-center">
          <p className="text-sm text-[#4B554B]">No hay entregas para hoy.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {entregasHoy.map((pedido) => (
            <li
              key={pedido.id}
              className="bg-white rounded-xl p-4 border border-stone-200 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-[#1C1F1C]">
                    {pedido.cliente}
                  </p>
                  <p className="text-sm text-[#4B554B] mt-0.5">
                    {pedido.direccion}
                  </p>
                </div>
                <ChipEstado estado={pedido.estado} />
              </div>

              <div className="flex items-center justify-between gap-2 text-sm text-[#4B554B]">
                <span>{pedido.horaEntrega || 'Sin hora'}</span>
                <span>
                  {pedido.pagado
                    ? `Pagado · ${pedido.metodoPago}`
                    : `Por cobrar · ${pedido.metodoPago}`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-100">
                <span className="monto-dinero text-lg text-[#1C1F1C]">
                  {formatearMoneda(pedido.total)}
                </span>

                {pedido.estado === 'En camino' && (
                  <button
                    type="button"
                    onClick={() => manejarClickEntregar(pedido)}
                    aria-label={`Marcar entregado pedido de ${pedido.cliente}`}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <IconoCheck className="w-4 h-4" />
                    <span>Marcar entregado</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pedidoPorCobrar && (
        <ModalConfirmarPago
          pedido={pedidoPorCobrar}
          onConfirmar={async (metodoPago) => {
            const id = pedidoPorCobrar.id;
            await onMarcarEntregado(id, { pagado: true, metodoPago });
            setPedidoPorCobrar(null);
          }}
          onCerrar={() => setPedidoPorCobrar(null)}
        />
      )}
    </section>
  );
}
