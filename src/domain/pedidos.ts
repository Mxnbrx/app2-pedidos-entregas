export type EstadoPedido =
  | 'Pendiente'
  | 'Preparando'
  | 'En camino'
  | 'Entregado'
  | 'Cancelado';

export type MetodoPago = 'Efectivo' | 'Tarjeta';

export interface LineaPedido {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface CambioEstado {
  estado: EstadoPedido;
  fechaHora: string;
}

export interface Pedido {
  id: string;
  numero: number;
  cliente: string;
  telefono: string;
  direccion: string;
  fechaEntrega: string;
  horaEntrega: string;
  lineas: LineaPedido[];
  total: number;
  metodoPago: MetodoPago;
  pagado: boolean;
  repartidor: string;
  estado: EstadoPedido;
  historial: CambioEstado[];
}

export interface LineaPedidoInput {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
}

export interface NuevoPedidoInput {
  cliente: string;
  telefono: string;
  direccion: string;
  fechaEntrega: string;
  horaEntrega: string;
  repartidor: string;
  metodoPago: MetodoPago;
  pagado: boolean;
  lineas: LineaPedidoInput[];
}

export interface ErroresLinea {
  descripcion?: string;
  cantidad?: string;
  precioUnitario?: string;
}

export interface ErroresValidacion {
  cliente?: string;
  direccion?: string;
  fechaEntrega?: string;
  lineasGeneral?: string;
  lineas: Record<number, ErroresLinea>;
}

export interface ResultadoValidacion {
  valido: boolean;
  errores: ErroresValidacion;
}

export interface ResumenEntregasHoy {
  pendientesDeEntregar: number;
  enCamino: number;
  entregadas: number;
  totalCobradoHoy: number;
}

export const ESTADOS_PEDIDO: ReadonlyArray<EstadoPedido> = [
  'Pendiente',
  'Preparando',
  'En camino',
  'Entregado',
  'Cancelado',
];

const TRANSICIONES_PERMITIDAS: Record<EstadoPedido, ReadonlyArray<EstadoPedido>> = {
  Pendiente: ['Preparando', 'Cancelado'],
  Preparando: ['En camino', 'Cancelado'],
  'En camino': ['Entregado', 'Cancelado'],
  Entregado: [],
  Cancelado: [],
};

function esFechaISOValida(fecha: string): boolean {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (coincidencia === null) {
    return false;
  }
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const fechaReal = new Date(anio, mes - 1, dia);
  return (
    fechaReal.getFullYear() === anio &&
    fechaReal.getMonth() === mes - 1 &&
    fechaReal.getDate() === dia
  );
}

function redondearMoneda(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function obtenerFechaLocalISO(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function obtenerAyerLocalISO(fecha: Date = new Date()): string {
  const ayer = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - 1);
  return obtenerFechaLocalISO(ayer);
}

export function formatearNumeroPedido(numero: number): string {
  return `#${String(numero).padStart(3, '0')}`;
}

export function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(redondearMoneda(monto));
}

export function formatearFechaLarga(fechaISO: string): string {
  const partes = fechaISO.split('-').map(Number);
  if (partes.length !== 3 || partes.some((n) => Number.isNaN(n))) {
    return fechaISO;
  }
  const [anio, mes, dia] = partes;
  const fecha = new Date(anio, mes - 1, dia);
  const texto = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatearFechaEntrega(
  fechaISO: string,
  hoyISO: string = obtenerFechaLocalISO(),
  ayerISO: string = obtenerAyerLocalISO()
): string {
  if (fechaISO === hoyISO) {
    return 'Hoy';
  }
  if (fechaISO === ayerISO) {
    return 'Ayer';
  }
  const partes = fechaISO.split('-').map(Number);
  if (partes.length !== 3 || partes.some((n) => Number.isNaN(n))) {
    return fechaISO;
  }
  const [anio, mes, dia] = partes;
  const fecha = new Date(anio, mes - 1, dia);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(fecha);
}

export function formatearFechaHoraHistorial(isoFechaHora: string): string {
  const fecha = new Date(isoFechaHora);
  if (Number.isNaN(fecha.getTime())) {
    return isoFechaHora;
  }
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(fecha);
}

export function calcularSubtotalLinea(cantidad: number, precioUnitario: number): number {
  if (!Number.isFinite(cantidad) || !Number.isFinite(precioUnitario)) {
    return 0;
  }
  if (cantidad <= 0 || precioUnitario <= 0) {
    return 0;
  }
  return redondearMoneda(cantidad * precioUnitario);
}

export function calcularTotal(
  lineas: ReadonlyArray<Pick<LineaPedidoInput, 'cantidad' | 'precioUnitario'>>
): number {
  const suma = lineas.reduce((acumulado, linea) => {
    return acumulado + calcularSubtotalLinea(linea.cantidad, linea.precioUnitario);
  }, 0);
  return redondearMoneda(suma);
}

export function validarPedido(
  input: NuevoPedidoInput,
  fechaHoy: string = obtenerFechaLocalISO()
): ResultadoValidacion {
  const errores: ErroresValidacion = {
    lineas: {},
  };

  if (input.cliente.trim().length === 0) {
    errores.cliente = 'El nombre del cliente es obligatorio.';
  }

  if (input.direccion.trim().length === 0) {
    errores.direccion = 'La dirección de entrega es obligatoria.';
  }

  const fecha = input.fechaEntrega.trim();
  if (fecha.length === 0) {
    errores.fechaEntrega = 'La fecha de entrega es obligatoria.';
  } else if (!esFechaISOValida(fecha)) {
    errores.fechaEntrega = 'La fecha de entrega no es válida.';
  } else if (fecha < fechaHoy) {
    errores.fechaEntrega = 'La fecha de entrega no puede ser anterior a hoy.';
  }

  if (input.lineas.length === 0) {
    errores.lineasGeneral = 'Agrega al menos una línea al pedido.';
  }

  input.lineas.forEach((linea, indice) => {
    const errorLinea: ErroresLinea = {};

    if (linea.descripcion.trim().length === 0) {
      errorLinea.descripcion = 'La descripción es obligatoria.';
    }

    if (!Number.isFinite(linea.cantidad)) {
      errorLinea.cantidad = 'La cantidad debe ser mayor o igual a 1.';
    } else if (!Number.isInteger(linea.cantidad)) {
      errorLinea.cantidad = 'La cantidad debe ser un número entero.';
    } else if (linea.cantidad < 1) {
      errorLinea.cantidad = 'La cantidad debe ser mayor o igual a 1.';
    }

    if (!Number.isFinite(linea.precioUnitario) || linea.precioUnitario <= 0) {
      errorLinea.precioUnitario = 'El precio unitario debe ser mayor a 0.';
    }

    if (
      errorLinea.descripcion ||
      errorLinea.cantidad ||
      errorLinea.precioUnitario
    ) {
      errores.lineas[indice] = errorLinea;
    }
  });

  const valido =
    !errores.cliente &&
    !errores.direccion &&
    !errores.fechaEntrega &&
    !errores.lineasGeneral &&
    Object.keys(errores.lineas).length === 0;

  return { valido, errores };
}

export function obtenerSiguienteNumero(pedidos: ReadonlyArray<Pedido>): number {
  if (pedidos.length === 0) {
    return 1;
  }
  const maxNumero = pedidos.reduce(
    (max, pedido) => (pedido.numero > max ? pedido.numero : max),
    0
  );
  return maxNumero + 1;
}

export function crearPedido(
  input: NuevoPedidoInput,
  pedidosExistentes: ReadonlyArray<Pedido>,
  ahora: Date = new Date()
): Pedido {
  const fechaHoy = obtenerFechaLocalISO(ahora);
  const validacion = validarPedido(input, fechaHoy);
  if (!validacion.valido) {
    const primerErrorLinea = Object.values(validacion.errores.lineas)
      .flatMap((errorLinea) => [
        errorLinea.descripcion,
        errorLinea.cantidad,
        errorLinea.precioUnitario,
      ])
      .find((mensaje) => mensaje !== undefined);
    const primerError =
      validacion.errores.cliente ??
      validacion.errores.direccion ??
      validacion.errores.fechaEntrega ??
      validacion.errores.lineasGeneral ??
      primerErrorLinea ??
      'El pedido tiene datos inválidos.';
    throw new Error(primerError);
  }

  const numero = obtenerSiguienteNumero(pedidosExistentes);
  const lineas: LineaPedido[] = input.lineas.map((linea) => {
    const precio = redondearMoneda(linea.precioUnitario);
    return {
      descripcion: linea.descripcion.trim(),
      cantidad: linea.cantidad,
      precioUnitario: precio,
      subtotal: calcularSubtotalLinea(linea.cantidad, precio),
    };
  });

  const total = calcularTotal(lineas);
  const estadoInicial: EstadoPedido = 'Pendiente';

  return {
    id: `pedido-${numero}-${ahora.getTime()}`,
    numero,
    cliente: input.cliente.trim(),
    telefono: input.telefono.trim(),
    direccion: input.direccion.trim(),
    fechaEntrega: input.fechaEntrega.trim(),
    horaEntrega: input.horaEntrega.trim(),
    lineas,
    total,
    metodoPago: input.metodoPago,
    pagado: input.pagado,
    repartidor: input.repartidor.trim(),
    estado: estadoInicial,
    historial: [
      {
        estado: estadoInicial,
        fechaHora: ahora.toISOString(),
      },
    ],
  };
}

export function puedeTransicionar(
  estadoActual: EstadoPedido,
  estadoNuevo: EstadoPedido
): boolean {
  return TRANSICIONES_PERMITIDAS[estadoActual].includes(estadoNuevo);
}

export function cambiarEstado(
  pedido: Pedido,
  estadoNuevo: EstadoPedido,
  opciones?: {
    pagado?: boolean;
    metodoPago?: MetodoPago;
    ahora?: Date;
  }
): Pedido {
  if (!puedeTransicionar(pedido.estado, estadoNuevo)) {
    throw new Error(
      `No se puede cambiar el estado de "${pedido.estado}" a "${estadoNuevo}".`
    );
  }

  const ahora = opciones?.ahora ?? new Date();
  return {
    ...pedido,
    estado: estadoNuevo,
    pagado: opciones?.pagado !== undefined ? opciones.pagado : pedido.pagado,
    metodoPago:
      opciones?.metodoPago !== undefined ? opciones.metodoPago : pedido.metodoPago,
    historial: [
      ...pedido.historial,
      {
        estado: estadoNuevo,
        fechaHora: ahora.toISOString(),
      },
    ],
  };
}

export function obtenerEntregasDeHoy(
  pedidos: ReadonlyArray<Pedido>,
  fechaHoy: string
): Pedido[] {
  return pedidos
    .filter(
      (pedido) =>
        pedido.fechaEntrega === fechaHoy && pedido.estado !== 'Cancelado'
    )
    .slice()
    .sort((a, b) => {
      const horaA = a.horaEntrega.trim();
      const horaB = b.horaEntrega.trim();
      if (horaA === '' && horaB === '') {
        return a.numero - b.numero;
      }
      if (horaA === '') {
        return 1;
      }
      if (horaB === '') {
        return -1;
      }
      const comparacionHora = horaA.localeCompare(horaB);
      return comparacionHora !== 0 ? comparacionHora : a.numero - b.numero;
    });
}

export function calcularResumenEntregasHoy(
  pedidos: ReadonlyArray<Pedido>,
  fechaHoy: string
): ResumenEntregasHoy {
  const entregasHoy = obtenerEntregasDeHoy(pedidos, fechaHoy);

  let pendientesDeEntregar = 0;
  let enCamino = 0;
  let entregadas = 0;
  let totalCobradoHoy = 0;

  for (const pedido of entregasHoy) {
    if (pedido.estado === 'Pendiente' || pedido.estado === 'Preparando') {
      pendientesDeEntregar += 1;
    } else if (pedido.estado === 'En camino') {
      enCamino += 1;
    } else if (pedido.estado === 'Entregado') {
      entregadas += 1;
      if (pedido.pagado) {
        totalCobradoHoy += pedido.total;
      }
    }
  }

  return {
    pendientesDeEntregar,
    enCamino,
    entregadas,
    totalCobradoHoy: redondearMoneda(totalCobradoHoy),
  };
}

export function crearPedidosSemilla(ahora: Date = new Date()): Pedido[] {
  const hoy = obtenerFechaLocalISO(ahora);
  const ayer = obtenerAyerLocalISO(ahora);
  const marcaHoy = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate(),
    9,
    0,
    0
  ).toISOString();
  const marcaAyer = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate() - 1,
    12,
    0,
    0
  ).toISOString();

  return [
    {
      id: 'seed-pedido-1',
      numero: 1,
      cliente: 'María López',
      telefono: '555 123 4567',
      direccion: 'Calle Flores 123',
      fechaEntrega: hoy,
      horaEntrega: '13:00',
      lineas: [
        {
          descripcion: 'Pan dulce',
          cantidad: 2,
          precioUnitario: 25,
          subtotal: 50,
        },
        {
          descripcion: 'Pastel de chocolate',
          cantidad: 1,
          precioUnitario: 180,
          subtotal: 180,
        },
      ],
      total: 230,
      metodoPago: 'Efectivo',
      pagado: false,
      repartidor: 'Juan',
      estado: 'Preparando',
      historial: [{ estado: 'Preparando', fechaHora: marcaHoy }],
    },
    {
      id: 'seed-pedido-2',
      numero: 2,
      cliente: 'Carlos Ruiz',
      telefono: '555 987 6543',
      direccion: 'Av. Juárez 45',
      fechaEntrega: hoy,
      horaEntrega: '15:30',
      lineas: [
        {
          descripcion: 'Torta de milanesa',
          cantidad: 3,
          precioUnitario: 65,
          subtotal: 195,
        },
      ],
      total: 195,
      metodoPago: 'Tarjeta',
      pagado: true,
      repartidor: '',
      estado: 'Pendiente',
      historial: [{ estado: 'Pendiente', fechaHora: marcaHoy }],
    },
    {
      id: 'seed-pedido-3',
      numero: 3,
      cliente: 'Ana Torres',
      telefono: '555 456 7890',
      direccion: 'Calle Olivos 8',
      fechaEntrega: hoy,
      horaEntrega: '18:00',
      lineas: [
        {
          descripcion: 'Charola de tacos',
          cantidad: 1,
          precioUnitario: 240,
          subtotal: 240,
        },
        {
          descripcion: 'Refresco 2 L',
          cantidad: 2,
          precioUnitario: 45,
          subtotal: 90,
        },
      ],
      total: 330,
      metodoPago: 'Efectivo',
      pagado: false,
      repartidor: 'Luis',
      estado: 'En camino',
      historial: [{ estado: 'En camino', fechaHora: marcaHoy }],
    },
    {
      id: 'seed-pedido-4',
      numero: 4,
      cliente: 'Pedro Sánchez',
      telefono: '555 234 5678',
      direccion: 'Calle Robles 210',
      fechaEntrega: ayer,
      horaEntrega: '12:00',
      lineas: [
        {
          descripcion: 'Paquete de galletas',
          cantidad: 1,
          precioUnitario: 60,
          subtotal: 60,
        },
      ],
      total: 60,
      metodoPago: 'Efectivo',
      pagado: true,
      repartidor: 'Juan',
      estado: 'Entregado',
      historial: [{ estado: 'Entregado', fechaHora: marcaAyer }],
    },
  ];
}
