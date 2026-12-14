import { IconoEntregas, IconoPedidos } from './Iconos';

export type PestanaActiva = 'pedidos' | 'entregas';

interface BarraNavegacionProps {
  pestanaActiva: PestanaActiva;
  onCambiarPestana: (pestana: PestanaActiva) => void;
}

export function BarraNavegacion({
  pestanaActiva,
  onCambiarPestana,
}: BarraNavegacionProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200"
    >
      <div className="max-w-[720px] mx-auto grid grid-cols-2 h-16 px-2">
        <button
          type="button"
          onClick={() => onCambiarPestana('pedidos')}
          aria-current={pestanaActiva === 'pedidos' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-lg transition-colors cursor-pointer ${
            pestanaActiva === 'pedidos'
              ? 'text-[#166534] font-semibold'
              : 'text-[#4B554B] hover:text-[#1C1F1C]'
          }`}
        >
          <IconoPedidos className="w-5 h-5" />
          <span className="text-xs leading-none whitespace-nowrap">Pedidos</span>
        </button>

        <button
          type="button"
          onClick={() => onCambiarPestana('entregas')}
          aria-current={pestanaActiva === 'entregas' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-lg transition-colors cursor-pointer ${
            pestanaActiva === 'entregas'
              ? 'text-[#166534] font-semibold'
              : 'text-[#4B554B] hover:text-[#1C1F1C]'
          }`}
        >
          <IconoEntregas className="w-5 h-5" />
          <span className="text-xs leading-none whitespace-nowrap">Entregas</span>
        </button>
      </div>
    </nav>
  );
}
