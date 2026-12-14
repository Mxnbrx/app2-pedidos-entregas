/**
 * Doble en memoria de `firebase/firestore` para tests. Guarda los
 * documentos en un mapa por ruta completa ("negocios/<uid>/pedidos/<id>")
 * y entiende `collection`, `doc`, `setDoc`, `updateDoc`, `getDoc`,
 * `getDocs`, `query`, `where`, `orderBy` y `runTransaction`.
 * Solo se usa en tests; el código de producción nunca lo importa.
 */

export interface RefColeccion {
  __ruta: string;
}

export interface RefDocumento {
  __id: string;
  __ruta: string;
}

interface Filtro {
  __tipo: 'where';
  campo: string;
  op: string;
  valor: unknown;
}

interface Orden {
  __tipo: 'orderBy';
  campo: string;
  direccion: 'asc' | 'desc';
}

interface Consulta {
  __coleccion: RefColeccion;
  __filtros: Filtro[];
  __orden: Orden[];
}

type Fila = Record<string, unknown>;

const base = new Map<string, Fila>();
let contadorIds = 0;

export function reiniciarFirestoreFake(): void {
  base.clear();
  contadorIds = 0;
}

export function contarDocumentos(rutaColeccion: string): number {
  let total = 0;
  for (const ruta of base.keys()) {
    if (
      ruta.startsWith(`${rutaColeccion}/`) &&
      ruta.slice(rutaColeccion.length + 1).indexOf('/') === -1
    ) {
      total += 1;
    }
  }
  return total;
}

export function leerDocumento(ruta: string): Fila | undefined {
  const fila = base.get(ruta);
  return fila === undefined ? undefined : { ...fila };
}

function esRefColeccion(valor: unknown): valor is RefColeccion {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    '__ruta' in valor &&
    !('__id' in valor)
  );
}

function esRefDocumento(valor: unknown): valor is RefDocumento {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    '__ruta' in valor &&
    '__id' in valor
  );
}

function snapDe(ruta: string) {
  const id = ruta.slice(ruta.lastIndexOf('/') + 1);
  return {
    data: () => {
      const fila = base.get(ruta);
      return fila === undefined ? undefined : { ...fila };
    },
    exists: () => base.has(ruta),
    id,
  };
}

function documentosDeColeccion(rutaColeccion: string) {
  const rutas: string[] = [];
  for (const ruta of base.keys()) {
    if (
      ruta.startsWith(`${rutaColeccion}/`) &&
      ruta.slice(rutaColeccion.length + 1).indexOf('/') === -1
    ) {
      rutas.push(ruta);
    }
  }
  return rutas.sort();
}

function aplicarConsulta(consulta: Consulta) {
  let rutas = documentosDeColeccion(consulta.__coleccion.__ruta);
  for (const filtro of consulta.__filtros) {
    if (filtro.op !== '==') {
      throw new Error(`El doble de Firestore solo entiende where "==", no "${filtro.op}".`);
    }
    rutas = rutas.filter((ruta) => base.get(ruta)?.[filtro.campo] === filtro.valor);
  }
  for (const orden of consulta.__orden) {
    const filas = rutas.map((ruta) => ({ fila: base.get(ruta) as Fila, ruta }));
    filas.sort((a, b) => {
      const va = a.fila[orden.campo];
      const vb = b.fila[orden.campo];
      if (va === vb) {
        return a.ruta.localeCompare(b.ruta);
      }
      if (typeof va === 'string' && typeof vb === 'string') {
        return orden.direccion === 'asc'
          ? va.localeCompare(vb)
          : vb.localeCompare(va);
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return orden.direccion === 'asc' ? va - vb : vb - va;
      }
      return 0;
    });
    rutas = filas.map((f) => f.ruta);
  }
  return { docs: rutas.map((ruta) => snapDe(ruta)) };
}

export function collection(
  _db: unknown,
  ...segmentos: string[]
): RefColeccion {
  return { __ruta: segmentos.join('/') };
}

export function doc(
  primero: unknown,
  ...restantes: unknown[]
): RefDocumento {
  if (esRefColeccion(primero)) {
    const id =
      typeof restantes[0] === 'string'
        ? restantes[0]
        : `id-${(contadorIds += 1)}`;
    return { __id: id, __ruta: `${primero.__ruta}/${id}` };
  }
  const segmentos = restantes.filter(
    (s): s is string => typeof s === 'string',
  );
  const ruta = segmentos.join('/');
  const id = segmentos[segmentos.length - 1] as string;
  return { __id: id, __ruta: ruta };
}

export function setDoc(
  ref: RefDocumento,
  datos: Fila,
  opciones?: { merge?: boolean },
): void {
  if (opciones?.merge === true) {
    base.set(ref.__ruta, { ...(base.get(ref.__ruta) ?? {}), ...datos });
  } else {
    base.set(ref.__ruta, { ...datos });
  }
}

export function updateDoc(ref: RefDocumento, datos: Fila): void {
  if (!base.has(ref.__ruta)) {
    throw new Error('No existe el documento.');
  }
  base.set(ref.__ruta, { ...(base.get(ref.__ruta) as Fila), ...datos });
}

export function getDoc(ref: RefDocumento) {
  return snapDe(ref.__ruta);
}

export function getDocs(objetivo: RefColeccion | Consulta) {
  if (esRefColeccion(objetivo)) {
    return {
      docs: documentosDeColeccion(objetivo.__ruta).map((ruta) => snapDe(ruta)),
    };
  }
  return aplicarConsulta(objetivo);
}

export function query(
  coleccionRef: RefColeccion,
  ...restricciones: (Filtro | Orden)[]
): Consulta {
  return {
    __coleccion: coleccionRef,
    __filtros: restricciones.filter(
      (r): r is Filtro => r.__tipo === 'where',
    ),
    __orden: restricciones.filter(
      (r): r is Orden => r.__tipo === 'orderBy',
    ),
  };
}

export function where(
  campo: string,
  op: string,
  valor: unknown,
): Filtro {
  return { __tipo: 'where', campo, op, valor };
}

export function orderBy(
  campo: string,
  direccion: 'asc' | 'desc' = 'asc',
): Orden {
  return { __tipo: 'orderBy', campo, direccion };
}

export function getFirestore(): Record<string, never> {
  return {};
}

interface OperacionLote {
  datos: Fila;
  ref: RefDocumento;
  tipo: 'set' | 'update';
}

export function writeBatch(_db: unknown) {
  const operaciones: OperacionLote[] = [];
  return {
    commit: async () => {
      for (const op of operaciones) {
        if (op.tipo === 'set') {
          setDoc(op.ref, op.datos);
        } else {
          updateDoc(op.ref, op.datos);
        }
      }
    },
    set(ref: RefDocumento, datos: Fila) {
      operaciones.push({ datos, ref, tipo: 'set' });
      return this;
    },
    update(ref: RefDocumento, datos: Fila) {
      operaciones.push({ datos, ref, tipo: 'update' });
      return this;
    },
  };
}

export async function runTransaction<T>(
  _db: unknown,
  fn: (tx: {
    get: (objetivo: RefDocumento | RefColeccion | Consulta) => unknown;
    set: (ref: RefDocumento, datos: Fila) => void;
    update: (ref: RefDocumento, datos: Fila) => void;
  }) => Promise<T> | T,
): Promise<T> {
  return fn({
    get: (objetivo) => {
      if (esRefDocumento(objetivo)) {
        return getDoc(objetivo);
      }
      return getDocs(objetivo as RefColeccion | Consulta);
    },
    set: (ref, datos) => setDoc(ref, datos),
    update: (ref, datos) => updateDoc(ref, datos),
  });
}

/** El objeto que `vi.mock('firebase/firestore')` devuelve. */
export const moduloFirestoreFake = {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
};
