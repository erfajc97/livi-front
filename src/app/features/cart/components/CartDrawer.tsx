import { useEffect, useState } from 'react';
import { useCartStore } from '@/app/store/cart/cartStore';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import {
  useDeliveryOffsetQuery,
  useDispatchCutoffQuery,
  useFreeShippingThresholdQuery,
} from '@/app/tanstack-queries/settingsQuery';
import {
  DEFAULT_DISPATCH_CUTOFF_HOUR,
  deliveryWindow,
  dispatchDayOffset,
} from '@/app/helpers/deliveryWindow';

/** Minutos que faltan para la hora de corte (hora de Ecuador, UTC-5 fijo). */
function minutesToCutoff(cutoffHour: number, now = new Date()): number {
  const ec = new Date(now.getTime() - 5 * 3600_000);
  const current = ec.getUTCHours() * 60 + ec.getUTCMinutes();
  return Math.max(0, cutoffHour * 60 - current);
}

const iconClose = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/**
 * Carrito lateral LIVI (prototipo): panel de 440 px que entra en 260 ms con
 * el fondo al 62 % de brillo. Barra de envío gratis (umbral del admin),
 * regalo, "Sale hoy si confirmas en…" y tope por stock en cada línea.
 * Siempre montado para animar la entrada y la salida.
 */
export default function CartDrawer() {
  const items = useCartStore((s) => s.items);
  const open = useCartStore((s) => s.isDrawerOpen);
  const setOpen = useCartStore((s) => s.setDrawerOpen);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const isGift = useCartStore((s) => s.isGift);
  const giftMessage = useCartStore((s) => s.giftMessage);
  const setGift = useCartStore((s) => s.setGift);
  const { data: freeShippingFrom = 0 } = useFreeShippingThresholdQuery();
  const { data: cutoffHour = DEFAULT_DISPATCH_CUTOFF_HOUR } = useDispatchCutoffQuery();
  const { data: offset = 0 } = useDeliveryOffsetQuery();

  // El carrito vive en localStorage: se pinta tras montar para no romper la hidratación.
  const [mounted, setMounted] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Refresca la cuenta atrás cada 30 s mientras está abierto.
    const id = window.setInterval(() => setTick((t) => t + 1), 30_000);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearInterval(id);
      document.body.style.overflow = prev;
    };
  }, [open, setOpen]);

  const close = () => setOpen(false);
  const lines = mounted ? items : [];
  const subtotal = lines.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const missing = Math.max(0, freeShippingFrom - subtotal);

  void tick;
  const shipsToday = dispatchDayOffset(cutoffHour) === 0;
  const left = minutesToCutoff(cutoffHour);
  const cutLine = shipsToday
    ? `Sale hoy si confirmas en ${Math.floor(left / 60)} h ${left % 60} min.`
    : `Sale mañana. Llega el ${deliveryWindow(offset, cutoffHour)}.`;

  return (
    <>
      <div
        className={`fixed inset-0 z-[80] bg-[rgba(20,14,12,.38)] transition-opacity duration-[260ms] ease-livi ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Tu carrito"
        aria-hidden={!open}
        {...(open ? {} : ({ inert: '' } as object))}
        className={`fixed bottom-0 right-0 top-0 z-[81] flex w-[min(440px,100%)] flex-col bg-white text-ink transition-transform duration-[260ms] ease-livi ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-line px-[22px] py-4">
          <h2 className="m-0 font-heading text-2xl">Tu carrito</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar carrito"
            className="inline-flex h-10 w-10 items-center justify-center"
          >
            {iconClose}
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-[22px] py-1">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
              <span className="livi-horse text-accent" aria-hidden="true" />
              <p className="m-0 font-heading text-xl">Tu carrito está vacío</p>
              <a href="/catalogo" onClick={close} className="btn-livi">Ver la tienda</a>
            </div>
          ) : (
            <>
              {lines.map((item) => {
                const atMax = item.maxQty != null && item.quantity >= item.maxQty;
                return (
                  <div key={item.variantId} className="grid grid-cols-[84px_1fr_auto] gap-3.5 border-b border-line py-[18px]">
                    <div className="aspect-[4/5] overflow-hidden bg-card">
                      {item.image && (
                        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-heading text-[17px] leading-tight">{item.name}</div>
                      {(item.variationName || item.size) && (
                        <div className="text-[13px] text-text-muted">
                          {[item.variationName, item.size].filter(Boolean).join(' / ')}
                        </div>
                      )}
                      <div className="mt-2.5 inline-flex items-center border border-line">
                        <button
                          type="button"
                          onClick={() => updateQty(item.variantId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="h-8 w-8 disabled:opacity-30"
                          aria-label="Quitar uno"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => !atMax && updateQty(item.variantId, item.quantity + 1)}
                          disabled={atMax}
                          className="h-8 w-8 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Agregar uno"
                        >
                          +
                        </button>
                      </div>
                      {atMax && item.maxQty != null && (
                        <div className="mt-1.5 text-[13px] text-accent">
                          Máximo disponible: {item.maxQty} {item.maxQty === 1 ? 'unidad' : 'unidades'}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="mt-2 block border-0 bg-transparent p-0 text-[13px] text-text-muted underline"
                      >
                        Eliminar
                      </button>
                    </div>
                    <div className="text-[15px]">{formatCurrency(item.price * item.quantity)}</div>
                  </div>
                );
              })}

              <div className="mt-[18px] bg-soft px-4 py-3.5">
                <label className="flex cursor-pointer items-start gap-3 text-left text-[15px]">
                  <input
                    type="checkbox"
                    checked={isGift}
                    onChange={(e) => setGift(e.target.checked)}
                    className="mt-[3px] h-[19px] w-[19px] flex-none accent-accent"
                  />
                  <span>
                    Es para regalo
                    <small className="block text-[13px] text-text-muted">
                      Sin precios dentro y tu mensaje escrito a mano. Sin costo.
                    </small>
                  </span>
                </label>
                {isGift && (
                  <>
                    <label htmlFor="livi-gift-msg" className="sr-only">Mensaje de regalo</label>
                    <textarea
                      id="livi-gift-msg"
                      value={giftMessage}
                      onChange={(e) => setGift(true, e.target.value)}
                      maxLength={180}
                      placeholder="Tu mensaje (máx. 180 caracteres)"
                      className="mt-2.5 min-h-[70px] w-full resize-none border border-line bg-white p-2.5 text-[15px] focus:border-accent focus:outline-none"
                    />
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {lines.length > 0 && (
          <footer className="border-t border-line bg-white px-[22px] pb-5 pt-4">
            {freeShippingFrom > 0 && (
              <div className="mb-3 mt-0.5 text-sm">
                {missing > 0 ? (
                  <>Te faltan <b className="font-medium text-accent">{formatCurrency(missing)}</b> para el envío gratis</>
                ) : (
                  <b className="font-medium text-accent">Tu envío es gratis</b>
                )}
                <i className="mt-2 block h-1 bg-line">
                  <span
                    className="block h-full bg-accent transition-[width] duration-[400ms] ease-livi"
                    style={{ width: `${Math.min(100, (subtotal / freeShippingFrom) * 100)}%` }}
                  />
                </i>
              </div>
            )}
            <div className="mb-3 mt-1 bg-soft px-3 py-2.5 text-[13px]">{cutLine}</div>
            <div className="flex justify-between py-1 text-[15px]">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between py-1 text-sm text-text-muted">
              <span>Envío</span>
              <span>{freeShippingFrom > 0 && missing === 0 ? 'Gratis' : 'Se calcula en el siguiente paso'}</span>
            </div>
            <a href="/checkout" className="btn-livi btn-livi--full mt-2.5">
              Finalizar compra · {formatCurrency(subtotal)}
            </a>
            <div className="mt-3 text-center">
              <button type="button" onClick={close} className="lnk text-sm text-accent">
                Seguir comprando
              </button>
            </div>
          </footer>
        )}
      </aside>
    </>
  );
}
