import { useState, type FormEvent } from 'react';
import {
  calcularSubtotalLinea,
  calcularTotal,
  formatearMoneda,
  obtenerFechaLocalISO,
  validarPedido,
  type ErroresValidacion,
  type MetodoPago,
  type NuevoPedidoInput,
} from '../domain/pedidos';
import { IconoMas, IconoVolver } from './Iconos';

interface LineaFormulario {
  uid: number;
  descripcion: string;
  cantidadTexto: string;
  precioTexto: string;
}

interface FormularioNuevoPedidoProps {
  onGuardar: (input: NuevoPedidoInput) => Promise<void>;
  onCancelar: () => void;
}

function parsearNumero(texto: string): number {
  const limpio = texto.trim();
  if (limpio === '') {
    return Number.NaN;
  }
  return Number(limpio);
}

export function FormularioNuevoPedido({
  onGuardar,
  onCancelar,
}: FormularioNuevoPedidoProps) {
  const hoyISO = obtenerFechaLocalISO();

  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState(hoyISO);
  const [horaEntrega, setHoraEntrega] = useState('');
  const [repartidor, setRepartidor] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('Efectivo');
  const [pagado, setPagado] = useState(false);

  const [contadorUid, setContadorUid] = useState(2);
  const [lineas, setLineas] = useState<LineaFormulario[]>([
    { uid: 1, descripcion: '', cantidadTexto: '1', precioTexto: '' },
  ]);

  const [errores, setErrores] = useState<ErroresValidacion | null>(null);
  const [guardando, setGuardando] = useState(false);

  const lineasNumericas = lineas.map((linea) => ({
    descripcion: linea.descripcion,
    cantidad: parsearNumero(linea.cantidadTexto),
    precioUnitario: parsearNumero(linea.precioTexto),
  }));

  const totalCalculado = calcularTotal(lineasNumericas);

  function actualizarLinea(
    uid: number,
    campo: 'descripcion' | 'cantidadTexto' | 'precioTexto',
    valor: string
  ) {
    setLineas((prev) =>
      prev.map((linea) =>
        linea.uid === uid ? { ...linea, [campo]: valor } : linea
      )
    );
  }

  function agregarLinea() {
    const siguienteUid = contadorUid;
    setContadorUid((prev) => prev + 1);
    setLineas((prev) => [
      ...prev,
      { uid: siguienteUid, descripcion: '', cantidadTexto: '1', precioTexto: '' },
    ]);
  }

  function quitarLinea(uid: number) {
    setLineas((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      return prev.filter((linea) => linea.uid !== uid);
    });
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando) {
      return;
    }

    const input: NuevoPedidoInput = {
      cliente,
      telefono,
      direccion,
      fechaEntrega,
      horaEntrega,
      repartidor,
      metodoPago,
      pagado,
      lineas: lineasNumericas,
    };

    const resultado = validarPedido(input, obtenerFechaLocalISO());
    if (!resultado.valido) {
      setErrores(resultado.errores);
      return;
    }

    setErrores(null);
    setGuardando(true);
    try {
      await onGuardar(input);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-nuevo-pedido" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer"
        >
          <IconoVolver className="w-4 h-4" />
          <span>Volver a Pedidos</span>
        </button>
      </div>

      <header>
        <h1
          id="titulo-nuevo-pedido"
          className="text-2xl font-bold tracking-tight text-[#1C1F1C]"
        >
          Nuevo pedido
        </h1>
        <p className="mt-1 text-sm text-[#4B554B]">
          Los campos con * son obligatorios.
        </p>
      </header>

      <form onSubmit={manejarEnvio} noValidate className="space-y-4">
        <div className="bg-white rounded-xl p-4 border border-stone-200 space-y-4">
          <h2 className="text-base font-semibold text-[#1C1F1C]">
            Datos de entrega y pago
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="campo-cliente"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Cliente *
              </label>
              <input
                id="campo-cliente"
                type="text"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Ej. María López"
                aria-invalid={errores?.cliente ? 'true' : undefined}
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
              {errores?.cliente && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errores.cliente}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="campo-telefono"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Teléfono
              </label>
              <input
                id="campo-telefono"
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej. 555 123 4567"
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="campo-repartidor"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Repartidor
              </label>
              <input
                id="campo-repartidor"
                type="text"
                value={repartidor}
                onChange={(e) => setRepartidor(e.target.value)}
                placeholder="Opcional"
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="campo-direccion"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Dirección de entrega *
              </label>
              <input
                id="campo-direccion"
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Calle, número y referencias"
                aria-invalid={errores?.direccion ? 'true' : undefined}
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
              {errores?.direccion && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errores.direccion}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="campo-fecha"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Fecha de entrega *
              </label>
              <input
                id="campo-fecha"
                type="date"
                value={fechaEntrega}
                onChange={(e) => setFechaEntrega(e.target.value)}
                aria-invalid={errores?.fechaEntrega ? 'true' : undefined}
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
              {errores?.fechaEntrega && (
                <p role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                  {errores.fechaEntrega}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="campo-hora"
                className="block text-sm font-medium text-[#1C1F1C] mb-1"
              >
                Hora de entrega
              </label>
              <input
                id="campo-hora"
                type="time"
                value={horaEntrega}
                onChange={(e) => setHoraEntrega(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
              />
            </div>

            <div>
              <fieldset>
                <legend className="block text-sm font-medium text-[#1C1F1C] mb-1">
                  Método de pago
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(['Efectivo', 'Tarjeta'] as const).map((opcion) => {
                    const activo = metodoPago === opcion;
                    return (
                      <label
                        key={opcion}
                        className={`flex items-center justify-center gap-2 min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                          activo
                            ? 'border-[#166534] bg-green-50 text-[#166534]'
                            : 'border-stone-300 bg-white text-[#1C1F1C] hover:bg-stone-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="metodoPago"
                          value={opcion}
                          checked={activo}
                          onChange={() => setMetodoPago(opcion)}
                          className="accent-[#166534]"
                        />
                        <span>{opcion}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div className="flex items-end">
              <label
                htmlFor="campo-pagado"
                className="flex items-center gap-2.5 w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-[#1C1F1C] cursor-pointer hover:bg-stone-50"
              >
                <input
                  id="campo-pagado"
                  type="checkbox"
                  checked={pagado}
                  onChange={(e) => setPagado(e.target.checked)}
                  className="w-4 h-4 accent-[#166534]"
                />
                <span>Pagado</span>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-stone-200 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1C1F1C]">
              Líneas del pedido
            </h2>
            <button
              type="button"
              onClick={agregarLinea}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#166534] text-sm font-medium text-[#166534] bg-white hover:bg-green-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <IconoMas className="w-4 h-4" />
              <span>Agregar línea</span>
            </button>
          </div>

          {errores?.lineasGeneral && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C]">
              {errores.lineasGeneral}
            </p>
          )}

          <div className="space-y-4 divide-y divide-stone-200">
            {lineas.map((linea, indice) => {
              const errorLinea = errores?.lineas[indice];
              const cantidadNum = parsearNumero(linea.cantidadTexto);
              const precioNum = parsearNumero(linea.precioTexto);
              const subtotal = calcularSubtotalLinea(cantidadNum, precioNum);

              return (
                <div
                  key={linea.uid}
                  className={indice > 0 ? 'pt-4 space-y-3' : 'space-y-3'}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`linea-desc-${linea.uid}`}
                        className="block text-sm font-medium text-[#1C1F1C] mb-1"
                      >
                        Descripción *
                      </label>
                      <input
                        id={`linea-desc-${linea.uid}`}
                        type="text"
                        value={linea.descripcion}
                        onChange={(e) =>
                          actualizarLinea(linea.uid, 'descripcion', e.target.value)
                        }
                        placeholder="Ej. Pan dulce"
                        aria-invalid={errorLinea?.descripcion ? 'true' : undefined}
                        className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
                      />
                      {errorLinea?.descripcion && (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-[#B91C1C]"
                        >
                          {errorLinea.descripcion}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`linea-cant-${linea.uid}`}
                        className="block text-sm font-medium text-[#1C1F1C] mb-1"
                      >
                        Cantidad *
                      </label>
                      <input
                        id={`linea-cant-${linea.uid}`}
                        type="number"
                        step="any"
                        min="1"
                        value={linea.cantidadTexto}
                        onChange={(e) =>
                          actualizarLinea(linea.uid, 'cantidadTexto', e.target.value)
                        }
                        aria-invalid={errorLinea?.cantidad ? 'true' : undefined}
                        className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
                      />
                      {errorLinea?.cantidad && (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-[#B91C1C]"
                        >
                          {errorLinea.cantidad}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`linea-precio-${linea.uid}`}
                        className="block text-sm font-medium text-[#1C1F1C] mb-1"
                      >
                        Precio unitario *
                      </label>
                      <input
                        id={`linea-precio-${linea.uid}`}
                        type="number"
                        step="any"
                        min="0"
                        value={linea.precioTexto}
                        onChange={(e) =>
                          actualizarLinea(linea.uid, 'precioTexto', e.target.value)
                        }
                        placeholder="0.00"
                        aria-invalid={
                          errorLinea?.precioUnitario ? 'true' : undefined
                        }
                        className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#1C1F1C] focus:outline-none focus:ring-2 focus:ring-[#166534] focus:border-[#166534]"
                      />
                      {errorLinea?.precioUnitario && (
                        <p
                          role="alert"
                          className="mt-1 text-xs font-medium text-[#B91C1C]"
                        >
                          {errorLinea.precioUnitario}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-[#4B554B]">
                      Subtotal: {formatearMoneda(subtotal)}
                    </span>
                    <button
                      type="button"
                      onClick={() => quitarLinea(linea.uid)}
                      disabled={lineas.length <= 1}
                      aria-label={`Quitar línea ${indice + 1}`}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-sm font-medium border border-stone-200 text-[#B91C1C] hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-stone-200 flex items-center justify-between">
          <span className="text-base font-semibold text-[#1C1F1C]">Total</span>
          <span
            data-testid="total-nuevo-pedido"
            className="monto-dinero text-2xl text-[#1C1F1C]"
          >
            {formatearMoneda(totalCalculado)}
          </span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancelar}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm font-medium text-[#1C1F1C] hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#166534] text-sm font-semibold text-white hover:bg-[#14532D] transition-colors cursor-pointer disabled:opacity-60"
          >
            {guardando ? 'Guardando…' : 'Guardar pedido'}
          </button>
        </div>
      </form>
    </section>
  );
}
