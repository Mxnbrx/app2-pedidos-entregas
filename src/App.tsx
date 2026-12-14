import { useCallback, useEffect, useMemo, useState } from 'react';
import { entrarConGoogle, salirDeSesion } from './auth/auth';
import { useSesion } from './auth/useSesion';
import { BarraNavegacion, type PestanaActiva } from './components/BarraNavegacion';
import { DetallePedido } from './components/DetallePedido';
import { FormularioNuevoPedido } from './components/FormularioNuevoPedido';
import { InicioSesion } from './components/InicioSesion';
import { VistaEntregas } from './components/VistaEntregas';
import { VistaPedidos } from './components/VistaPedidos';
import { hayFirebaseConfigurado } from './data/firebase';
import { RepositorioFirestore } from './data/repositorioFirestore';
import { RepositorioLocal } from './data/repositorioLocal';
import type {
  EstadoPedido,
  MetodoPago,
  NuevoPedidoInput,
  Pedido,
} from './domain/pedidos';

/**
 * NEGOCIO_ID del modo local: sin Firebase configurado, los pedidos
 * viven en localStorage bajo este negocio de demostración. Con
 * Firebase, el negocio es el UID del usuario autenticado y este
 * valor no se usa.
 */
export const NEGOCIO_ID = 'demo-negocio';

type SubvistaPedidos = 'lista' | 'nuevo' | 'detalle';

export default function App() {
  // Con Firebase configurado (variables VITE_FIREBASE_*), los datos
  // viven en Firestore y la entrada es con Google; sin él, la app
  // sigue en modo local para poder probarla antes de conectarlo.
  const configurado = hayFirebaseConfigurado();
  const sesion = useSesion();
  const repositorio = useMemo(
    () => (configurado ? new RepositorioFirestore() : new RepositorioLocal()),
    [configurado]
  );
  const negocioId =
    configurado && sesion.estado === 'sesion'
      ? sesion.usuario.uid
      : NEGOCIO_ID;

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [errorDatos, setErrorDatos] = useState('');
  const [pestanaActiva, setPestanaActiva] = useState<PestanaActiva>('pedidos');
  const [subvistaPedidos, setSubvistaPedidos] =
    useState<SubvistaPedidos>('lista');
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState<string | null>(
    null
  );

  const refrescar = useCallback(async () => {
    // Sin sesión no se toca Firestore: los pedidos del negocio solo
    // se cargan cuando el usuario ya entró.
    if (configurado && sesion.estado !== 'sesion') {
      return;
    }
    try {
      const nuevos = await repositorio.listarPedidos(negocioId);
      setPedidos(nuevos);
      setErrorDatos('');
    } catch (e) {
      setErrorDatos(
        e instanceof Error ? e.message : 'No se pudieron cargar los pedidos.'
      );
    } finally {
      setCargandoDatos(false);
    }
  }, [repositorio, negocioId, configurado, sesion.estado]);

  useEffect(() => {
    void refrescar();
  }, [refrescar]);

  // Al salir (o cambiar de cuenta) no quedan pedidos del negocio
  // anterior en pantalla.
  useEffect(() => {
    if (configurado && sesion.estado !== 'sesion') {
      setPedidos([]);
      setPedidoSeleccionadoId(null);
      setSubvistaPedidos('lista');
      setPestanaActiva('pedidos');
      setCargandoDatos(true);
    }
  }, [configurado, sesion.estado]);

  const pedidoSeleccionado =
    pedidoSeleccionadoId !== null
      ? pedidos.find((p) => p.id === pedidoSeleccionadoId) ?? null
      : null;

  function manejarCambiarPestana(pestana: PestanaActiva) {
    setPestanaActiva(pestana);
    if (pestana === 'pedidos') {
      setSubvistaPedidos('lista');
      setPedidoSeleccionadoId(null);
    }
  }

  async function manejarGuardarNuevoPedido(input: NuevoPedidoInput) {
    try {
      await repositorio.crearPedido(input, negocioId);
      await refrescar();
      setSubvistaPedidos('lista');
      setPedidoSeleccionadoId(null);
    } catch (e) {
      setErrorDatos(
        e instanceof Error ? e.message : 'No se pudo guardar el pedido.'
      );
    }
  }

  async function manejarCambiarEstado(
    id: string,
    estadoNuevo: EstadoPedido,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ) {
    try {
      await repositorio.cambiarEstadoPedido(id, estadoNuevo, negocioId, opciones);
      await refrescar();
    } catch (e) {
      setErrorDatos(
        e instanceof Error ? e.message : 'No se pudo cambiar el estado.'
      );
    }
  }

  async function manejarMarcarEntregadoDesdeEntregas(
    id: string,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ) {
    await manejarCambiarEstado(id, 'Entregado', opciones);
  }

  if (configurado && sesion.estado === 'cargando') {
    return (
      <div className="min-h-screen bg-[#F8F7F2] text-[#1C1F1C]">
        <main className="max-w-[720px] mx-auto px-4 pt-6 pb-28">
          <p>Cargando…</p>
        </main>
      </div>
    );
  }

  if (configurado && sesion.estado === 'sin-sesion') {
    return (
      <div className="min-h-screen bg-[#F8F7F2] text-[#1C1F1C]">
        <main className="max-w-[720px] mx-auto px-4 pt-6 pb-28">
          <InicioSesion
            onEntrar={async () => {
              await entrarConGoogle();
            }}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#1C1F1C]">
      <main className="max-w-[720px] mx-auto px-4 pt-6 pb-28">
        {configurado && sesion.estado === 'sesion' ? (
          <p className="mb-4 flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs text-[#1C1F1C]">
            <span>
              Sesión: {sesion.usuario.nombre ?? sesion.usuario.correo ?? sesion.usuario.uid}
            </span>
            <button
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
              data-testid="sesion-salir"
              onClick={() => {
                void salirDeSesion();
              }}
              type="button"
            >
              Salir
            </button>
          </p>
        ) : (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Modo local — sin Firebase todavía: los pedidos se guardan solo
            en este navegador.
          </p>
        )}

        {errorDatos.length > 0 && (
          <p
            className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            role="alert"
          >
            {errorDatos}
          </p>
        )}

        {cargandoDatos ? (
          <p>Cargando pedidos…</p>
        ) : (
          <>
            {pestanaActiva === 'pedidos' && subvistaPedidos === 'lista' && (
              <VistaPedidos
                pedidos={pedidos}
                onNuevoPedido={() => setSubvistaPedidos('nuevo')}
                onVerPedido={(id) => {
                  setPedidoSeleccionadoId(id);
                  setSubvistaPedidos('detalle');
                }}
              />
            )}

            {pestanaActiva === 'pedidos' && subvistaPedidos === 'nuevo' && (
              <FormularioNuevoPedido
                onGuardar={manejarGuardarNuevoPedido}
                onCancelar={() => setSubvistaPedidos('lista')}
              />
            )}

            {pestanaActiva === 'pedidos' &&
              subvistaPedidos === 'detalle' &&
              pedidoSeleccionado !== null && (
                <DetallePedido
                  pedido={pedidoSeleccionado}
                  onVolver={() => {
                    setSubvistaPedidos('lista');
                    setPedidoSeleccionadoId(null);
                  }}
                  onCambiarEstado={manejarCambiarEstado}
                />
              )}

            {pestanaActiva === 'entregas' && (
              <VistaEntregas
                pedidos={pedidos}
                onMarcarEntregado={manejarMarcarEntregadoDesdeEntregas}
              />
            )}
          </>
        )}
      </main>

      <BarraNavegacion
        pestanaActiva={pestanaActiva}
        onCambiarPestana={manejarCambiarPestana}
      />
    </div>
  );
}
