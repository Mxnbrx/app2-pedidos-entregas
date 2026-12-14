import { describe, expect, it } from 'vitest';
import {
  calcularResumenEntregasHoy,
  calcularTotal,
  cambiarEstado,
  crearPedido,
  crearPedidosSemilla,
  formatearMoneda,
  formatearNumeroPedido,
  obtenerAyerLocalISO,
  obtenerEntregasDeHoy,
  obtenerFechaLocalISO,
  obtenerSiguienteNumero,
  validarPedido,
  type NuevoPedidoInput,
} from './pedidos';

const FECHA_BASE = new Date(2026, 11, 9, 10, 0, 0);
const HOY = obtenerFechaLocalISO(FECHA_BASE);
const AYER = obtenerAyerLocalISO(FECHA_BASE);

function crearInputValido(overrides?: Partial<NuevoPedidoInput>): NuevoPedidoInput {
  return {
    cliente: 'Elena Gómez',
    telefono: '555 111 2233',
    direccion: 'Calle Pino 14',
    fechaEntrega: HOY,
    horaEntrega: '14:00',
    repartidor: 'Luis',
    metodoPago: 'Efectivo',
    pagado: false,
    lineas: [
      { descripcion: 'Conchas', cantidad: 2, precioUnitario: 50 },
      { descripcion: 'Café de olla', cantidad: 1, precioUnitario: 35 },
    ],
    ...overrides,
  };
}

describe('calcularTotal', () => {
  it('suma cantidad por precio unitario de todas las líneas', () => {
    expect(
      calcularTotal([
        { cantidad: 2, precioUnitario: 25 },
        { cantidad: 1, precioUnitario: 180 },
      ])
    ).toBe(230);
  });

  it('ignora líneas con cantidad o precio no válidos en el total en vivo', () => {
    expect(
      calcularTotal([
        { cantidad: Number.NaN, precioUnitario: 25 },
        { cantidad: 2, precioUnitario: 0 },
        { cantidad: 1, precioUnitario: 60 },
      ])
    ).toBe(60);
  });
});

describe('validarPedido', () => {
  it('rechaza cantidad decimal 1.5 con el mensaje exacto', () => {
    const res = validarPedido(
      crearInputValido({
        lineas: [{ descripcion: 'Pan', cantidad: 1.5, precioUnitario: 20 }],
      }),
      HOY
    );
    expect(res.valido).toBe(false);
    expect(res.errores.lineas[0]?.cantidad).toBe(
      'La cantidad debe ser un número entero.'
    );
  });

  it('rechaza fecha anterior a hoy con el mensaje exacto', () => {
    const res = validarPedido(crearInputValido({ fechaEntrega: AYER }), HOY);
    expect(res.valido).toBe(false);
    expect(res.errores.fechaEntrega).toBe(
      'La fecha de entrega no puede ser anterior a hoy.'
    );
  });

  it('rechaza una fecha con formato o día inexistente', () => {
    for (const fechaEntrega of ['no-es-fecha', '2027-02-30', '2027-13-01']) {
      const res = validarPedido(crearInputValido({ fechaEntrega }), HOY);
      expect(res.valido).toBe(false);
      expect(res.errores.fechaEntrega).toBeTruthy();
    }
  });

  it('rechaza precio menor o igual a cero y campos obligatorios vacíos', () => {
    const res = validarPedido(
      crearInputValido({
        cliente: '   ',
        direccion: '',
        fechaEntrega: '',
        lineas: [{ descripcion: '', cantidad: 0, precioUnitario: 0 }],
      }),
      HOY
    );
    expect(res.valido).toBe(false);
    expect(res.errores.cliente).toBeTruthy();
    expect(res.errores.direccion).toBeTruthy();
    expect(res.errores.fechaEntrega).toBeTruthy();
    expect(res.errores.lineas[0]?.descripcion).toBeTruthy();
    expect(res.errores.lineas[0]?.cantidad).toBeTruthy();
    expect(res.errores.lineas[0]?.precioUnitario).toBeTruthy();
  });

  it('exige al menos una línea', () => {
    const res = validarPedido(crearInputValido({ lineas: [] }), HOY);
    expect(res.valido).toBe(false);
    expect(res.errores.lineasGeneral).toBeTruthy();
  });
});

describe('semilla', () => {
  it('genera 4 pedidos con fechas relativas, totales exactos y siguiente #005', () => {
    const semilla = crearPedidosSemilla(FECHA_BASE);
    expect(semilla).toHaveLength(4);
    expect(semilla.map((p) => [p.numero, p.cliente, p.total, p.estado])).toEqual([
      [1, 'María López', 230, 'Preparando'],
      [2, 'Carlos Ruiz', 195, 'Pendiente'],
      [3, 'Ana Torres', 330, 'En camino'],
      [4, 'Pedro Sánchez', 60, 'Entregado'],
    ]);
    expect(semilla[0].fechaEntrega).toBe(HOY);
    expect(semilla[1].pagado).toBe(true);
    expect(semilla[3].fechaEntrega).toBe(AYER);
    for (const pedido of semilla) {
      expect(pedido.historial).toHaveLength(1);
      expect(pedido.historial[0].estado).toBe(pedido.estado);
    }
    expect(obtenerSiguienteNumero(semilla)).toBe(5);
    expect(formatearNumeroPedido(5)).toBe('#005');
  });

  it('el siguiente número sin pedidos es 1', () => {
    expect(obtenerSiguienteNumero([])).toBe(1);
  });
});

describe('crearPedido', () => {
  it('asigna consecutivo mayor+1 y cancelar no libera el número', () => {
    const semilla = crearPedidosSemilla(FECHA_BASE);
    const pedido5 = crearPedido(crearInputValido(), semilla, FECHA_BASE);
    expect(pedido5.numero).toBe(5);
    expect(pedido5.total).toBe(135);
    expect(pedido5.estado).toBe('Pendiente');
    expect(pedido5.historial).toHaveLength(1);

    const cancelado = cambiarEstado(pedido5, 'Cancelado', { ahora: FECHA_BASE });
    const pedido6 = crearPedido(
      crearInputValido(),
      [...semilla, cancelado],
      FECHA_BASE
    );
    expect(pedido6.numero).toBe(6);
  });

  it('lanza el mensaje exacto cuando la cantidad no es entera', () => {
    expect(() =>
      crearPedido(
        crearInputValido({
          lineas: [{ descripcion: 'Pan', cantidad: 1.5, precioUnitario: 20 }],
        }),
        [],
        FECHA_BASE
      )
    ).toThrow('La cantidad debe ser un número entero.');
  });
});

describe('cambiarEstado', () => {
  it('solo avanza Pendiente → Preparando → En camino → Entregado y registra historial', () => {
    const semilla = crearPedidosSemilla(FECHA_BASE);
    const p2 = semilla[1];
    const preparando = cambiarEstado(p2, 'Preparando', { ahora: FECHA_BASE });
    expect(preparando.estado).toBe('Preparando');
    expect(preparando.historial).toHaveLength(2);

    expect(() => cambiarEstado(p2, 'Entregado', { ahora: FECHA_BASE })).toThrow();
    expect(() => cambiarEstado(p2, 'En camino', { ahora: FECHA_BASE })).toThrow();

    const enCamino = cambiarEstado(preparando, 'En camino', { ahora: FECHA_BASE });
    const entregado = cambiarEstado(enCamino, 'Entregado', {
      pagado: true,
      metodoPago: 'Tarjeta',
      ahora: FECHA_BASE,
    });
    expect(entregado.estado).toBe('Entregado');
    expect(entregado.pagado).toBe(true);
    expect(entregado.metodoPago).toBe('Tarjeta');
    expect(entregado.historial).toHaveLength(4);

    expect(() => cambiarEstado(entregado, 'Cancelado', { ahora: FECHA_BASE })).toThrow();
    const cancelado = cambiarEstado(p2, 'Cancelado', { ahora: FECHA_BASE });
    expect(() => cambiarEstado(cancelado, 'Entregado', { ahora: FECHA_BASE })).toThrow();
    expect(() => cambiarEstado(cancelado, 'Preparando', { ahora: FECHA_BASE })).toThrow();
  });
});

describe('entregas de hoy', () => {
  it('excluye cancelados y fechas pasadas, y deja Sin hora al final', () => {
    const semilla = crearPedidosSemilla(FECHA_BASE);
    const sinHora = crearPedido(
      crearInputValido({ cliente: 'Sin Hora', horaEntrega: '' }),
      semilla,
      FECHA_BASE
    );
    const cancelado = cambiarEstado(
      crearPedido(
        crearInputValido({ cliente: 'Cancelado', horaEntrega: '10:00' }),
        [...semilla, sinHora],
        FECHA_BASE
      ),
      'Cancelado',
      { ahora: FECHA_BASE }
    );

    const entregas = obtenerEntregasDeHoy([...semilla, sinHora, cancelado], HOY);
    expect(entregas.map((p) => p.cliente)).toEqual([
      'María López',
      'Carlos Ruiz',
      'Ana Torres',
      'Sin Hora',
    ]);
  });

  it('contadores y cobrado: 2 pendientes, 1 en camino, 0 entregadas, $0; tras cobrar #003, $330', () => {
    const semilla = crearPedidosSemilla(FECHA_BASE);
    expect(calcularResumenEntregasHoy(semilla, HOY)).toEqual({
      pendientesDeEntregar: 2,
      enCamino: 1,
      entregadas: 0,
      totalCobradoHoy: 0,
    });

    const anaEntregada = cambiarEstado(semilla[2], 'Entregado', {
      pagado: true,
      metodoPago: 'Efectivo',
      ahora: FECHA_BASE,
    });
    expect(anaEntregada.pagado).toBe(true);
    expect(anaEntregada.metodoPago).toBe('Efectivo');
    expect(
      calcularResumenEntregasHoy(
        [semilla[0], semilla[1], anaEntregada, semilla[3]],
        HOY
      )
    ).toEqual({
      pendientesDeEntregar: 2,
      enCamino: 0,
      entregadas: 1,
      totalCobradoHoy: 330,
    });
  });
});

describe('formato', () => {
  it('formatea moneda en pesos mexicanos', () => {
    expect(formatearMoneda(230)).toBe('$230.00');
    expect(formatearMoneda(0)).toBe('$0.00');
  });
});
