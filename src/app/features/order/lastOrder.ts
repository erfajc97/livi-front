/**
 * Instantánea del último pedido creado en este navegador.
 *
 * El checkout es sin registro: quien compra como invitado no puede consultar
 * `GET /orders/:id` (exige sesión), así que la confirmación se dibuja con lo
 * que el checkout guardó justo antes de redirigir. Son datos del propio
 * comprador, en su propio navegador, y se descartan a los 3 días.
 */
export interface LastOrderSnapshot {
  id: number | string;
  orderNumber?: string;
  name: string;
  email: string;
  total: number;
  /** 'TRANSFERENCIA' | 'PAYPHONE' */
  paymentMethod: string;
  isGift?: boolean;
  giftMessage?: string;
  /** 'shipping' | 'pickup' */
  deliveryMode?: string;
  createdAt: number;
}

const KEY = 'livi-last-order';
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 3;

export function saveLastOrder(snapshot: Omit<LastOrderSnapshot, 'createdAt'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...snapshot, createdAt: Date.now() }));
  } catch {
    /* almacenamiento bloqueado: la confirmación cae al modo genérico */
  }
}

/** Devuelve la instantánea si corresponde a `orden` (id o número) o si no se pide una concreta. */
export function loadLastOrder(orden?: string | null): LastOrderSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as LastOrderSnapshot;
    if (!snap || Date.now() - (snap.createdAt ?? 0) > MAX_AGE_MS) return null;
    if (orden && String(snap.id) !== orden && snap.orderNumber !== orden) return null;
    return snap;
  } catch {
    return null;
  }
}
