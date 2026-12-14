import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  contarDocumentos,
  leerDocumento,
  reiniciarFirestoreFake,
  setDoc,
} from '../test-helpers/firestoreFake';
import type { NuevoPedidoInput } from '../domain/pedidos';
import { RepositorioFirestore } from './repositorioFirestore';

vi.mock('firebase/firestore', async () => {
  const fake = await import('../test-helpers/firestoreFake');
  return fake.moduloFirestoreFake;
});

vi.mock('./firebase', () => ({
  hayFirebaseConfigurado: () => true,
  obtenerFirebase: () => ({ app: {}, auth: {}, db: {} }),
}));

const NEGOCIO_A = 'uid-negocio-a';
const NEGOCIO_B = 'uid-negocio-b';

function inputNuevoPedido(): NuevoPedidoInput {
  const hoy = new Date();
  const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return {
    cliente: 'Elena Gómez',
    telefono: '',
    direccion: 'Calle Pino 14',
    fechaEntrega: fechaHoy,
    horaEntrega: '',
    repartidor: '',
    metodoPago: 'Efectivo',
    pagado: false,
    lineas: [
      { descripcion: 'Conchas', cantidad: 2, precioUnitario: 50 },
      { descripcion: 'Café de olla', cantidad: 1, precioUnitario: 35 },
    ],
  };
}

describe('RepositorioFirestore — pedidos', () => {
  beforeEach(() => {
    reiniciarFirestoreFake();
  });

  test('negocio nuevo arranca con la semilla exacta bajo negocios/{uid}/pedidos', async () => {
    const repo = new RepositorioFirestore();
    const pedidos = await repo.listarPedidos(NEGOCIO_A);
    expect(pedidos.map((p) => [p.numero, p.cliente, p.total, p.estado])).toEqual([
      [1, 'María López', 230, 'Preparando'],
      [2, 'Carlos Ruiz', 195, 'Pendiente'],
      [3, 'Ana Torres', 330, 'En camino'],
      [4, 'Pedro Sánchez', 60, 'Entregado'],
    ]);
    expect(pedidos[1]?.pagado).toBe(true);
    expect(contarDocumentos(`negocios/${NEGOCIO_A}/pedidos`)).toBe(4);
    expect(
      leerDocumento(`negocios/${NEGOCIO_A}/pedidos/seed-pedido-1`)?.cliente
    ).toBe('María López');
    // La semilla se escribe una sola vez: otra instancia no la duplica.
    const repo2 = new RepositorioFirestore();
    expect(await repo2.listarPedidos(NEGOCIO_A)).toHaveLength(4);
    expect(contarDocumentos(`negocios/${NEGOCIO_A}/pedidos`)).toBe(4);
  });

  test('un negocio no ve los pedidos de otro', async () => {
    const repo = new RepositorioFirestore();
    await repo.listarPedidos(NEGOCIO_A);
    await repo.crearPedido(inputNuevoPedido(), NEGOCIO_A);
    const pedidosB = await repo.listarPedidos(NEGOCIO_B);
    expect(pedidosB).toHaveLength(4);
    expect(pedidosB.some((p) => p.cliente === 'Elena Gómez')).toBe(false);
    expect(await repo.listarPedidos(NEGOCIO_A)).toHaveLength(5);
  });

  test('crear pedido nuevo queda como #005 con total calculado y persiste', async () => {
    const repo = new RepositorioFirestore();
    await repo.listarPedidos(NEGOCIO_A);
    const creado = await repo.crearPedido(inputNuevoPedido(), NEGOCIO_A);
    expect(creado.numero).toBe(5);
    expect(creado.total).toBe(135);
    expect(creado.estado).toBe('Pendiente');
    const releidos = await new RepositorioFirestore().listarPedidos(NEGOCIO_A);
    expect(releidos.find((p) => p.numero === 5)?.cliente).toBe('Elena Gómez');
  });

  test('cobro: entregar #003 en Efectivo lo deja Entregado, pagado y con historial', async () => {
    const repo = new RepositorioFirestore();
    const pedidos = await repo.listarPedidos(NEGOCIO_A);
    const ana = pedidos.find((p) => p.numero === 3);
    expect(ana).toBeDefined();
    const entregado = await repo.cambiarEstadoPedido(
      (ana as { id: string }).id,
      'Entregado',
      NEGOCIO_A,
      { pagado: true, metodoPago: 'Efectivo' }
    );
    expect(entregado.estado).toBe('Entregado');
    expect(entregado.pagado).toBe(true);
    expect(entregado.metodoPago).toBe('Efectivo');
    expect(entregado.historial.at(-1)?.estado).toBe('Entregado');
    const releido = (await repo.listarPedidos(NEGOCIO_A)).find(
      (p) => p.numero === 3
    );
    expect(releido?.estado).toBe('Entregado');
    expect(releido?.pagado).toBe(true);
  });

  test('transición inválida rechaza y no escribe', async () => {
    const repo = new RepositorioFirestore();
    const pedidos = await repo.listarPedidos(NEGOCIO_A);
    const pedro = pedidos.find((p) => p.numero === 4) as { id: string };
    await expect(
      repo.cambiarEstadoPedido(pedro.id, 'Pendiente', NEGOCIO_A)
    ).rejects.toThrow('No se puede cambiar el estado de "Entregado" a "Pendiente".');
    const releido = (await repo.listarPedidos(NEGOCIO_A)).find(
      (p) => p.numero === 4
    );
    expect(releido?.estado).toBe('Entregado');
  });

  test('cambiar estado de un pedido que no existe rechaza con mensaje claro', async () => {
    const repo = new RepositorioFirestore();
    await repo.listarPedidos(NEGOCIO_A);
    await expect(
      repo.cambiarEstadoPedido('no-existe', 'Preparando', NEGOCIO_A)
    ).rejects.toThrow('No se encontró el pedido.');
  });

  test('un documento guardado con forma inválida se reporta, no se esconde', async () => {
    const repo = new RepositorioFirestore();
    await repo.listarPedidos(NEGOCIO_A);
    setDoc(
      { __id: 'roto', __ruta: `negocios/${NEGOCIO_A}/pedidos/roto` },
      { numero: 'uno' }
    );
    await expect(repo.listarPedidos(NEGOCIO_A)).rejects.toThrow(
      'Hay un pedido guardado con datos inválidos.'
    );
  });
});
