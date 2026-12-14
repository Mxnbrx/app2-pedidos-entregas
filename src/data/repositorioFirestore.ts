import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  writeBatch,
  type CollectionReference,
  type Firestore,
} from 'firebase/firestore';
import {
  cambiarEstado,
  crearPedido,
  crearPedidosSemilla,
  type EstadoPedido,
  type MetodoPago,
  type NuevoPedidoInput,
  type Pedido,
} from '../domain/pedidos';
import { obtenerFirebase } from './firebase';
import type { RepositorioPedidos } from './repositorio';
import { esPedidoValido } from './validarPedidoGuardado';

/**
 * Repositorio Firestore detrás de la misma interfaz que el local:
 * la UI no cambia. Una sola colección: datos en
 * `negocios/{negocioId}/pedidos/{pedidoId}`, con negocioId = UID
 * del usuario autenticado (las reglas hacen cumplir el aislamiento
 * en el servidor; este código nunca pide datos de otro negocio).
 *
 * La lista completa se lee sin `orderBy` y el orden por número se
 * hace en memoria: la colección de un negocio local es pequeña y
 * así no se necesita ningún índice compuesto.
 *
 * Concurrencia: crear lee los existentes para el siguiente número
 * y luego escribe; dos creaciones a la vez podrían repetir número.
 * Queda pendiente, como la concurrencia entre pestañas en App 1.
 */
export class RepositorioFirestore implements RepositorioPedidos {
  /** Negocios cuya semilla ya se revisó en esta instancia. */
  private semillaLista = new Set<string>();

  private db(): Firestore {
    return obtenerFirebase().db;
  }

  private coleccion(db: Firestore, negocioId: string): CollectionReference {
    return collection(db, 'negocios', negocioId, 'pedidos');
  }

  /**
   * Negocio nuevo (colección vacía) arranca con la semilla demo del
   * prompt, con fechas relativas hoy/ayer calculadas al sembrar.
   * Una sola revisión por instancia: la app crea un repositorio por
   * sesión. Como no hay borrado de pedidos en la base, una
   * colección vacía solo significa negocio nuevo.
   */
  private async asegurarSemilla(
    db: Firestore,
    negocioId: string
  ): Promise<void> {
    if (this.semillaLista.has(negocioId)) {
      return;
    }
    const snap = await getDocs(query(this.coleccion(db, negocioId)));
    if (snap.docs.length > 0) {
      this.semillaLista.add(negocioId);
      return;
    }
    const lote = writeBatch(db);
    for (const pedido of crearPedidosSemilla()) {
      lote.set(doc(db, 'negocios', negocioId, 'pedidos', pedido.id), pedido);
    }
    await lote.commit();
    this.semillaLista.add(negocioId);
  }

  async listarPedidos(negocioId: string): Promise<Pedido[]> {
    const db = this.db();
    await this.asegurarSemilla(db, negocioId);
    const snap = await getDocs(query(this.coleccion(db, negocioId)));
    const pedidos = snap.docs.map((documento) => {
      const datos: unknown = { ...documento.data(), id: documento.id };
      if (!esPedidoValido(datos)) {
        throw new Error('Hay un pedido guardado con datos inválidos.');
      }
      return datos;
    });
    return pedidos.sort((a, b) => a.numero - b.numero);
  }

  async crearPedido(
    input: NuevoPedidoInput,
    negocioId: string
  ): Promise<Pedido> {
    const existentes = await this.listarPedidos(negocioId);
    const nuevo = crearPedido(input, existentes);
    await setDoc(doc(this.db(), 'negocios', negocioId, 'pedidos', nuevo.id), nuevo);
    return nuevo;
  }

  async cambiarEstadoPedido(
    id: string,
    estadoNuevo: EstadoPedido,
    negocioId: string,
    opciones?: { pagado?: boolean; metodoPago?: MetodoPago }
  ): Promise<Pedido> {
    const db = this.db();
    await this.asegurarSemilla(db, negocioId);
    const referencia = doc(db, 'negocios', negocioId, 'pedidos', id);
    const snap = await getDoc(referencia);
    if (!snap.exists()) {
      throw new Error('No se encontró el pedido.');
    }
    const datos: unknown = { ...snap.data(), id: snap.id };
    if (!esPedidoValido(datos)) {
      throw new Error('Hay un pedido guardado con datos inválidos.');
    }
    const actualizado = cambiarEstado(datos, estadoNuevo, opciones);
    await setDoc(referencia, actualizado);
    return actualizado;
  }
}
