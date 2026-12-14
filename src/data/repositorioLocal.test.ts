import { beforeEach, describe, expect, it } from 'vitest';
import {
  crearPedidosSemilla,
  obtenerFechaLocalISO,
  type NuevoPedidoInput,
} from '../domain/pedidos';
import {
  CLAVE_RESPALDO_CORRUPTO,
  CLAVE_STORAGE_PEDIDOS,
  RepositorioLocal,
} from './repositorioLocal';

const NEGOCIO = 'demo-negocio';

function inputNuevoPedido(): NuevoPedidoInput {
  return {
    cliente: 'Elena Gómez',
    telefono: '',
    direccion: 'Calle Pino 14',
    fechaEntrega: obtenerFechaLocalISO(),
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

describe('RepositorioLocal — pedidos (interfaz asíncrona)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('la primera vez carga la semilla de 4 pedidos y la guarda', async () => {
    const repo = new RepositorioLocal();
    const pedidos = await repo.listarPedidos(NEGOCIO);
    expect(pedidos).toHaveLength(4);
    expect(pedidos[0]?.cliente).toBe('María López');
    expect(pedidos[0]?.total).toBe(230);
    const guardado = window.localStorage.getItem(CLAVE_STORAGE_PEDIDOS);
    expect(guardado).not.toBeNull();
    expect(JSON.parse(guardado ?? '[]')).toHaveLength(4);
  });

  it('respeta los pedidos ya guardados sin resembrar', async () => {
    window.localStorage.setItem(
      CLAVE_STORAGE_PEDIDOS,
      JSON.stringify(crearPedidosSemilla().slice(0, 2))
    );
    const pedidos = await new RepositorioLocal().listarPedidos(NEGOCIO);
    expect(pedidos.map((p) => p.numero)).toEqual([1, 2]);
  });

  it('si el JSON guardado está corrupto, lo respalda antes de resembrar', async () => {
    window.localStorage.setItem(CLAVE_STORAGE_PEDIDOS, '{esto no es json');
    const pedidos = await new RepositorioLocal().listarPedidos(NEGOCIO);
    expect(pedidos).toHaveLength(4);
    expect(window.localStorage.getItem(CLAVE_RESPALDO_CORRUPTO)).toBe(
      '{esto no es json'
    );
  });

  it('si lo guardado no tiene forma de pedidos, también lo respalda', async () => {
    window.localStorage.setItem(
      CLAVE_STORAGE_PEDIDOS,
      JSON.stringify([{ numero: 'uno' }])
    );
    const pedidos = await new RepositorioLocal().listarPedidos(NEGOCIO);
    expect(pedidos).toHaveLength(4);
    expect(window.localStorage.getItem(CLAVE_RESPALDO_CORRUPTO)).toContain(
      '"numero":"uno"'
    );
  });

  it('crear pedido nuevo queda como #005 y persiste al reabrir', async () => {
    const repo = new RepositorioLocal();
    await repo.listarPedidos(NEGOCIO);
    const creado = await repo.crearPedido(inputNuevoPedido(), NEGOCIO);
    expect(creado.numero).toBe(5);
    expect(creado.total).toBe(135);
    const releidos = await new RepositorioLocal().listarPedidos(NEGOCIO);
    expect(releidos).toHaveLength(5);
    expect(releidos.find((p) => p.numero === 5)?.cliente).toBe('Elena Gómez');
  });

  it('cobro: entregar #003 en Efectivo lo deja Entregado y pagado', async () => {
    const repo = new RepositorioLocal();
    const pedidos = await repo.listarPedidos(NEGOCIO);
    const ana = pedidos.find((p) => p.numero === 3) as { id: string };
    const entregado = await repo.cambiarEstadoPedido(ana.id, 'Entregado', NEGOCIO, {
      pagado: true,
      metodoPago: 'Efectivo',
    });
    expect(entregado.estado).toBe('Entregado');
    expect(entregado.pagado).toBe(true);
    const releido = (await repo.listarPedidos(NEGOCIO)).find(
      (p) => p.numero === 3
    );
    expect(releido?.estado).toBe('Entregado');
    expect(releido?.pagado).toBe(true);
  });

  it('transición inválida rechaza y no guarda', async () => {
    const repo = new RepositorioLocal();
    const pedidos = await repo.listarPedidos(NEGOCIO);
    const pedro = pedidos.find((p) => p.numero === 4) as { id: string };
    await expect(
      repo.cambiarEstadoPedido(pedro.id, 'Pendiente', NEGOCIO)
    ).rejects.toThrow('No se puede cambiar el estado de "Entregado" a "Pendiente".');
    const releido = (await repo.listarPedidos(NEGOCIO)).find(
      (p) => p.numero === 4
    );
    expect(releido?.estado).toBe('Entregado');
  });

  it('cambiar estado de un pedido que no existe rechaza con mensaje claro', async () => {
    const repo = new RepositorioLocal();
    await repo.listarPedidos(NEGOCIO);
    await expect(
      repo.cambiarEstadoPedido('no-existe', 'Preparando', NEGOCIO)
    ).rejects.toThrow('No se encontró el pedido.');
  });
});
