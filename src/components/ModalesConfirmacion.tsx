import { useState } from 'react';
import { formatearMoneda, formatearNumeroPedido, type MetodoPago, type Pedido } from '../domain/pedidos';

interface ModalConfirmarCancelacionProps {
  pedido: Pedido;
  onConfirmar: () => Promise<void>;
  onCerrar: () => void;
}

export function ModalConfirmarCancelacion({
  pedido,
  onConfirmar,
  onCerrar,
}: ModalConfirmarCancelacionProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-cancelar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg border border-stone-200">
        <h2
          id="titulo-modal-cancelar"
          className="text-lg font-semibold text-[#1C1F1C]"
        >
          ¿Seguro que quieres cancelar este pedido?
        </h2>
        <p className="mt-2 text-sm text-[#4B554B]">
          Pedido {formatearNumeroPedido(pedido.numero)} de {pedido.cliente}. Esta
          acción no se puede deshacer y el número no se vuelve a asignar.
        </p>

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={() => void onConfirmar()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#B91C1C] text-sm font-semibold text-white hover:bg-[#991B1B] transition-colors cursor-pointer"
          >
            Confirmar cancelación
          </button>
        </div>
      </div>
    </div>
  );
}

interface ModalConfirmarPagoProps {
  pedido: Pedido;
  onConfirmar: (metodoPago: MetodoPago) => Promise<void>;
  onCerrar: () => void;
}

export function ModalConfirmarPago({
  pedido,
  onConfirmar,
  onCerrar,
}: ModalConfirmarPagoProps) {
  const [metodo, setMetodo] = useState<MetodoPago>(pedido.metodoPago);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-cobro"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg border border-stone-200">
        <h2
          id="titulo-modal-cobro"
          className="text-lg font-semibold text-[#1C1F1C]"
        >
          Registrar cobro y entrega
        </h2>
        <p className="mt-1 text-sm text-[#4B554B]">
          Pedido {formatearNumeroPedido(pedido.numero)} de {pedido.cliente}
        </p>

        <div className="mt-4 rounded-xl bg-[#F8F7F2] p-3 border border-stone-200 flex items-center justify-between">
          <span className="text-sm font-medium text-[#4B554B]">Total a cobrar</span>
          <span className="monto-dinero text-xl text-[#1C1F1C]">
            {formatearMoneda(pedido.total)}
          </span>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-[#1C1F1C]">
            Método de cobro
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(['Efectivo', 'Tarjeta'] as const).map((opcion) => {
              const seleccionado = metodo === opcion;
              return (
                <label
                  key={opcion}
                  className={`flex items-center justify-center gap-2 min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                    seleccionado
                      ? 'border-[#166534] bg-green-50 text-[#166534]'
                      : 'border-stone-300 bg-white text-[#1C1F1C] hover:bg-stone-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="metodo-cobro-modal"
                    value={opcion}
                    checked={seleccionado}
                    onChange={() => setMetodo(opcion)}
                    className="accent-[#166534]"
                  />
                  <span>{opcion}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void onConfirmar(metodo)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer"
          >
            Confirmar entrega
          </button>
        </div>
      </div>
    </div>
  );
}
