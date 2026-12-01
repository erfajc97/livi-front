import { formatCurrency } from '@/app/helpers/formatCurrency';
import { useCartStore } from '@/app/store/cart/cartStore';
import { orderDeliveryLabel, DEFAULT_DISPATCH_CUTOFF_HOUR } from '@/app/helpers/deliveryWindow';
import { useDeliveryOffsetQuery, useDispatchCutoffQuery } from '@/app/tanstack-queries/settingsQuery';
import type { useCheckoutHook } from '../hooks/useCheckoutHook';
import { CO_FIELD } from './fieldClasses';

type CheckoutData = ReturnType<typeof useCheckoutHook>;

interface CheckoutOrderSummaryProps {
  data: CheckoutData;
}

/** "Solo quedan N unidades en {color}" — respeta singular. */
function stockMessage(max: number, color?: string) {
  const where = color ? ` en ${color}` : '';
  return max === 1 ? `Solo queda 1 unidad${where}` : `Solo quedan ${max} unidades${where}`;
}

/**
 * Resumen del pedido (prototipo `.co aside`): productos con cantidad limitada al
 * stock del color, regalo, cupón y desglose con el recargo Payphone aparte.
 * Los montos son una vista previa; el servidor hace el cálculo definitivo.
 */
export default function CheckoutOrderSummary({ data }: CheckoutOrderSummaryProps) {
  const {
    items, subtotal, couponDiscount, couponCode, couponApplied, couponLoading, couponMessage, couponFreeShipping,
    setCouponCode, handleApplyCoupon, handleRemoveCoupon, deliveryCost, deliveryMethod, isPickup, shippingPending,
    freeShippingApplies, freeShippingFrom, payphoneSurcharge, total,
  } = data;

  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const isGift = useCartStore((s) => s.isGift);
  const giftMessage = useCartStore((s) => s.giftMessage);
  const setGift = useCartStore((s) => s.setGift);

  const { data: deliveryOffset = 0 } = useDeliveryOffsetQuery();
  const { data: cutoffHour = DEFAULT_DISPATCH_CUTOFF_HOUR } = useDispatchCutoffQuery();

  const qty = items.reduce((n, i) => n + i.quantity, 0);
  const free = couponFreeShipping || freeShippingApplies;
  const afterDiscount = Math.max(0, subtotal - couponDiscount);
  const missingForFree = freeShippingFrom > 0 ? Math.max(0, freeShippingFrom - afterDiscount) : 0;

  const shippingValue = shippingPending
    ? <span className="text-text-muted">Se calcula al elegir tu ciudad</span>
    : free
      ? 'Gratis'
      : !deliveryMethod
        ? <span className="text-text-muted">—</span>
        : deliveryCost === 0
          ? (isPickup ? 'Sin costo' : 'Gratis')
          : formatCurrency(deliveryCost);

  return (
    <div>
      <h2 className="mb-1.5 text-[22px]">Tu pedido ({qty})</h2>

      <ul>
        {items.map((item) => {
          const limit = item.maxQty ?? item.stockAvailable;
          const atLimit = limit != null && item.quantity >= limit;
          return (
            <li key={item.variantId} className="grid grid-cols-[64px_1fr_auto] gap-3.5 border-b border-line py-3.5">
              <img
                src={item.image}
                alt={`${item.name}${item.variationName ? ` ${item.variationName}` : ''}`}
                className="aspect-[4/5] w-16 bg-card object-cover"
              />
              <div className="min-w-0">
                <div className="font-heading text-[17px] leading-tight">{item.name}</div>
                {(item.variationName || item.size) && (
                  <div className="font-body text-[13px] text-text-muted">
                    {[item.variationName, item.size && `Talla ${item.size}`].filter(Boolean).join(' / ')}
                  </div>
                )}
                <div className="mt-2 flex items-center gap-3">
                  <div className="inline-flex items-center border border-line bg-white">
                    <button
                      type="button"
                      aria-label="Quitar uno"
                      onClick={() => updateQty(item.variantId, item.quantity - 1)}
                      className="h-8 w-8 text-text-muted transition-colors hover:text-ink"
                    >
                      −
                    </button>
                    <span className="w-7 text-center font-body text-sm" aria-live="polite">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Agregar uno"
                      disabled={atLimit}
                      onClick={() => updateQty(item.variantId, item.quantity + 1)}
                      className="h-8 w-8 text-text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="font-body text-[13px] text-text-muted underline underline-offset-2 transition-colors hover:text-accent"
                  >
                    Eliminar
                  </button>
                </div>
                {atLimit && limit != null && (
                  <p className="mt-1.5 font-body text-[13px] text-accent">{stockMessage(limit, item.variationName)}</p>
                )}
              </div>
              <div className="font-body text-[15px]">{formatCurrency(item.price * item.quantity)}</div>
            </li>
          );
        })}
      </ul>

      {/* Regalo */}
      <div className="my-4">
        <label className="flex cursor-pointer items-start gap-3 font-body text-[15px]">
          <input
            type="checkbox"
            checked={isGift}
            onChange={(e) => setGift(e.target.checked)}
            className="mt-[3px] h-[19px] w-[19px] shrink-0 accent-accent"
          />
          <span>
            Es para regalo
            <small className="block text-[13px] text-text-muted">Sin precios dentro y tarjeta escrita a mano.</small>
          </span>
        </label>
        {isGift && (
          <>
            <label htmlFor="co-gift-msg" className="sr-only">Mensaje de regalo</label>
            <textarea
              id="co-gift-msg"
              maxLength={180}
              value={giftMessage}
              onChange={(e) => setGift(true, e.target.value)}
              placeholder="Tu mensaje (máx. 180 caracteres)"
              className={`${CO_FIELD} min-h-[70px] py-2.5`}
            />
          </>
        )}
      </div>

      {/* Cupón */}
      {couponApplied ? (
        <div className="my-3.5 flex items-center justify-between gap-3 border border-line bg-white px-3 py-2.5 font-body text-sm">
          <span>
            Cupón <b className="font-medium">{couponCode.toUpperCase()}</b>
            <span className="ml-2 text-ok">{couponFreeShipping ? 'Envío gratis' : `−${formatCurrency(couponDiscount)}`}</span>
          </span>
          <button type="button" onClick={handleRemoveCoupon} className="text-[13px] text-text-muted underline underline-offset-2 hover:text-accent">
            Quitar
          </button>
        </div>
      ) : (
        <form
          className="my-3.5 flex gap-2"
          onSubmit={(e) => { e.preventDefault(); handleApplyCoupon(); }}
        >
          <label htmlFor="co-coupon" className="sr-only">Cupón</label>
          <input
            id="co-coupon"
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Cupón"
            className="min-h-11 min-w-0 flex-1 border border-line bg-white px-3 font-body text-[15px] uppercase text-ink placeholder:normal-case focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={couponLoading || !couponCode.trim()}
            className="border border-accent bg-transparent px-4 font-body text-[13px] uppercase tracking-[0.1em] text-accent transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {couponLoading ? '…' : 'Aplicar'}
          </button>
        </form>
      )}
      {couponMessage && !couponApplied && (
        <p className="-mt-1.5 mb-3 font-body text-[13px] text-accent" role="alert">{couponMessage}</p>
      )}

      {/* Desglose */}
      <dl className="font-body text-[15px]">
        <Row label="Subtotal" value={formatCurrency(subtotal)} />
        {couponDiscount > 0 && (
          <Row label={`Cupón ${couponCode.toUpperCase()}`} value={`−${formatCurrency(couponDiscount)}`} tone="ok" />
        )}
        <Row label="Envío" value={shippingValue} />
        {payphoneSurcharge > 0 && <Row label="Recargo tarjeta 6 %" value={formatCurrency(payphoneSurcharge)} />}
        <div className="flex justify-between py-2.5 pb-3 text-lg font-medium">
          <dt>Total</dt>
          <dd>{formatCurrency(total)}</dd>
        </div>
      </dl>

      {!isPickup && !free && missingForFree > 0 && (
        <p className="font-body text-[13px] text-text-muted">
          Te faltan {formatCurrency(missingForFree)} para el envío gratis.
        </p>
      )}
      {!isPickup && items.length > 0 && (
        <p className="mt-1 font-body text-[13px] text-text-muted">{orderDeliveryLabel(deliveryOffset, cutoffHour)}</p>
      )}
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: React.ReactNode; tone?: 'ok' }) {
  return (
    <div className={`flex justify-between gap-4 py-1 ${tone === 'ok' ? 'text-ok' : ''}`}>
      <dt>{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
