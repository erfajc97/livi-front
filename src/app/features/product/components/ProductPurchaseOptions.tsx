import { useState, useEffect, useRef } from 'react';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import { colorHex } from '@/app/helpers/colorHex';
import { productUrl } from '@/app/helpers/productUrl';
import { useCartStore } from '@/app/store/cart/cartStore';
import { sonnerResponse } from '@/app/helpers/sonnerResponse';
import { DEFAULT_DISPATCH_CUTOFF_HOUR, deliveryRangeShort, dispatchDateShort } from '@/app/helpers/deliveryWindow';
import {
  useDeliveryOffsetQuery,
  useDispatchCutoffQuery,
  useFreeShippingThresholdQuery,
  useLowStockThresholdQuery,
} from '@/app/tanstack-queries/settingsQuery';
import type { Product, ProductVariant } from '@/app/types/global.types';
import FitImage from '@/app/components/FitImage';

interface ProductPurchaseOptionsProps {
  product: Product;
  selectedVariant?: ProductVariant | null;
  onVariantChange?: (variant: ProductVariant | null) => void;
  /** Productos "Combina con" (bajo los acordeones). */
  pairsWith?: Product[];
}

/**
 * Panel de compra de la ficha LIVI (ref. prototipo .panel).
 * Una variante es la COMBINACIÓN color (name) + talla (size): los swatches
 * eligen color, los botones eligen talla, y juntos resuelven la variante
 * exacta (su precio, stock y fotos). Si ninguna variante tiene talla, se usa
 * el catálogo de tallas del producto (product.sizes) como selector suelto; si
 * tampoco hay, no se muestra talla. Un producto sin variantes se vende igual
 * con variantId "p-<id>".
 */
/** Debajo de este stock se avisa "¡Quedan solo N unidades!". */
const LOW_STOCK_DEFAULT = 3;

/** Tonos de herraje que pueden venir en el nombre del color ("Espresso / Dorado"). */
const toneHex = (part: string): string => {
  const n = part.toLowerCase();
  if (n.includes('dorad') || n.includes('oro') || n.includes('gold')) return '#C9A45C';
  if (n.includes('plat') || n.includes('silver')) return '#C9CBCF';
  return colorHex(part);
};

/** Fondo del swatch: dos tonos si el nombre trae "Color / Herraje", si no el hex del admin. */
const swatchBackground = (v: ProductVariant): string => {
  const parts = (v.name ?? '').split('/').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const a = v.colorHex ?? toneHex(parts[0]);
    const b = toneHex(parts[1]);
    return `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)`;
  }
  return v.colorHex ?? colorHex(v.name);
};

/** "$200" si es entero; con decimales si no. */
const money = (n: number) => (Number.isInteger(n) ? `$${n}` : formatCurrency(n));

export default function ProductPurchaseOptions({
  product,
  selectedVariant: externalVariant,
  onVariantChange,
  pairsWith = [],
}: ProductPurchaseOptionsProps) {
  const variants = product.variants ?? [];

  // Clave de comparación: "X", "x" y "X " son la misma talla. Sin esto el
  // selector pintaba un botón por cada variante escrita distinto.
  const labelKey = (value?: string | null) =>
    (value ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();

  // Colores únicos por nombre, en orden de aparición (cada entrada representa
  // un color; su variante sirve para swatch, hex y fotos).
  const colors = (() => {
    const seen = new Map<string, ProductVariant>();
    for (const v of variants) {
      const key = labelKey(v.name);
      if (!seen.has(key)) seen.set(key, v);
    }
    return [...seen.values()];
  })();

  // Tallas: las que traen las variantes (combo real); si ninguna trae, cae al
  // catálogo del producto (tallas sueltas, sin variante por combinación).
  const variantSizes = (() => {
    const seen = new Map<string, string>();
    for (const v of variants) {
      const label = (v.size ?? '').replace(/\s+/g, ' ').trim();
      if (!label) continue;
      const key = label.toLocaleLowerCase();
      if (!seen.has(key)) seen.set(key, label);
    }
    return [...seen.values()];
  })();
  const hasComboSizes = variantSizes.length > 0;
  const sizes = hasComboSizes ? variantSizes : (product.sizes ?? []);

  /** Variantes de un color (comparación normalizada). */
  const variantsForColor = (color: string | null) =>
    variants.filter((v) => labelKey(v.name) === labelKey(color));

  const [selectedColor, setSelectedColor] = useState<string | null>(colors[0]?.name ?? null);
  const [selectedSize, setSelectedSize] = useState<string | null>(sizes[0] ?? null);
  const [hasHydrated, setHasHydrated] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const isGift = useCartStore((s) => s.isGift);
  const giftMessage = useCartStore((s) => s.giftMessage);
  const setGift = useCartStore((s) => s.setGift);

  // Variante resuelta: color + talla exactos; si el combo no existe, el
  // primero del color (mantiene precio/fotos del color aunque falte la talla).
  const selected =
    variants.find(
      (v) => labelKey(v.name) === labelKey(selectedColor) && labelKey(v.size) === labelKey(selectedSize),
    ) ??
    variantsForColor(selectedColor)[0] ??
    variants[0] ??
    null;

  // Avisar a la galería cuando cambia la variante resuelta.
  useEffect(() => {
    onVariantChange?.(selected);
  }, [selected?.id]);

  const handleSelectColor = (name: string) => {
    setSelectedColor(name);
    // Si la talla elegida no existe para este color, saltar a la primera que sí.
    if (hasComboSizes && selectedSize) {
      const exists = variantsForColor(name).some(
        (v) => labelKey(v.size) === labelKey(selectedSize),
      );
      if (!exists) {
        const firstForColor = variantsForColor(name).find((v) => v.size);
        setSelectedSize(firstForColor?.size ?? sizes[0] ?? null);
      }
    }
  };

  // Sync external variant prop (galería): null = volver al default.
  useEffect(() => {
    if (externalVariant === null) {
      setSelectedColor(colors[0]?.name ?? null);
      setSelectedSize(sizes[0] ?? null);
    }
  }, [externalVariant]);

  useEffect(() => {
    const unsub = useCartStore.subscribe((state: any) => {
      if (state._hasHydrated) setHasHydrated(true);
    });
    if (useCartStore.getState()._hasHydrated) setHasHydrated(true);
    return unsub;
  }, []);

  // ?variant=<id> — se llega desde el "+" de la card con un color ya elegido.
  // Se aplica tras montar (no en el estado inicial) para no romper la hidratación.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const variantId = new URLSearchParams(window.location.search).get('variant');
    if (!variantId) return;

    const variant = variants.find((v) => String(v.id) === variantId);
    if (variant) {
      setSelectedColor(variant.name ?? null);
      if (variant.size) setSelectedSize(variant.size);
    }
  }, [product.id]);

  // Ajustes del admin: días extra de entrega, hora de corte, envío gratis y
  // umbral de stock bajo.
  const { data: deliveryOffset = 0 } = useDeliveryOffsetQuery();
  const { data: cutoffHour = DEFAULT_DISPATCH_CUTOFF_HOUR } = useDispatchCutoffQuery();
  const { data: lowStockThreshold = LOW_STOCK_DEFAULT } = useLowStockThresholdQuery();
  const { data: freeShippingThreshold = 0 } = useFreeShippingThresholdQuery();

  // Number(): los decimales llegan como string desde el backend.
  const basePrice = Number(product.price ?? 0);
  // Stock del color/talla elegido (availableQuantity ya trae el del producto
  // si la variante no lleva stock propio).
  const stock = Number(selected?.availableQuantity ?? product.stock ?? 0);

  const currentPrice = Number(selected?.price ?? basePrice);
  const discount = product.discount ?? 0;
  const hasDiscount = discount > 0;
  const discountedPrice = hasDiscount ? currentPrice * (1 - discount / 100) : currentPrice;

  const inStock = stock > 0;
  // Con pocas unidades se avisa con la cantidad REAL del stock (nunca un aviso
  // escrito a mano).
  const isLow = inStock && stock <= lowStockThreshold;
  const colorLabel = selected?.name ? ` en ${selected.name}` : '';

  // Producto simple: sin variantes (el admin solo cargó nombre, precio y, a lo
  // sumo, tallas). Se vende igual: la línea del carrito es el producto base
  // ("p-<id>") y el checkout manda productId en vez de productVariationId.
  const isSimpleProduct = variants.length === 0;

  const getCartItem = () => {
    if (!selected) {
      if (!isSimpleProduct) return null;
      return {
        productId: product.id,
        variantId: selectedSize ? `p-${product.id}|${selectedSize}` : `p-${product.id}`,
        name: product.name,
        size: selectedSize ?? undefined,
        image: product.image ?? product.imageUrl ?? '',
        price: hasDiscount ? discountedPrice : currentPrice,
        quantity: 1,
        maxQty: inStock ? stock : undefined,
        stockAvailable: stock,
      };
    }
    return {
      productId: product.id,
      // Con combos reales (variante.color+talla) el id ya ES la combinación.
      // El "|talla" solo aplica al fallback de catálogo suelto (product.sizes);
      // en ambos casos el backend recibe el id numérico (parseInt corta en "|").
      variantId:
        !hasComboSizes && sizes.length > 0 && selectedSize
          ? `${selected.id}|${selectedSize}`
          : String(selected.id),
      name: product.name,
      variationName: selected.name,
      size: selectedSize ?? undefined,
      image: selected.images?.[0]?.url ?? product.image ?? product.imageUrl ?? '',
      price: hasDiscount ? discountedPrice : currentPrice,
      quantity: 1,
      maxQty: inStock ? stock : undefined,
      stockAvailable: stock,
    };
  };

  const proceedAdd = () => {
    const item = getCartItem();
    if (!item) return;
    addItem(item);
    // Añadir abre el carrito drawer: el cliente ve su pieza entrar sin salir
    // de la ficha. Para pagar: FINALIZAR COMPRA.
    useCartStore.getState().setDrawerOpen(true);
    sonnerResponse(`${product.name} agregado al carrito.`, 'success');
  };

  const sizeMissing = sizes.length > 0 && !selectedSize;

  const handleAddToCart = () => {
    if (!hasHydrated) { sonnerResponse('Cargando carrito...', 'error'); return; }
    if (!selected && !isSimpleProduct) { sonnerResponse('Selecciona un color.', 'error'); return; }
    if (sizeMissing) { sonnerResponse('Selecciona una talla.', 'error'); return; }
    if (!inStock) { sonnerResponse('No hay stock disponible.', 'error'); return; }
    proceedAdd();
  };

  // Barra fija móvil: visible desde que se abre la ficha y oculta mientras el
  // botón principal está en pantalla (IntersectionObserver).
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = addBtnRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // El store de regalo se hidrata desde localStorage tras montar: antes de eso
  // se pinta apagado para que coincida con el HTML del servidor.
  const giftOn = hasHydrated && isGift;

  const shippingNote = [
    freeShippingThreshold > 0 ? `Envío gratis desde ${money(freeShippingThreshold)}.` : null,
    'Transferencia sin recargo o tarjeta con Payphone.',
  ]
    .filter(Boolean)
    .join(' ');

  const addLabel = inStock ? 'Añadir al carrito' : 'Agotado';

  return (
    <div className="text-text">
      {/* Nombre y precio */}
      <h1 className="text-[clamp(26px,2.2vw,32px)]">{product.name}</h1>
      <div className="mb-5 mt-1.5 flex items-baseline gap-3 font-body text-lg font-medium text-accent">
        <span>{formatCurrency(discountedPrice)}</span>
        {hasDiscount && (
          <span className="text-sm font-normal text-text-muted line-through">
            {formatCurrency(currentPrice)}
          </span>
        )}
      </div>

      {/* Línea de stock: En stock / punto que late + "¡Quedan solo N…!" / Agotado */}
      <div
        role="status"
        className={`mb-1.5 inline-flex items-center gap-2.5 text-sm ${
          isLow ? 'bg-[#F6ECEC] px-3 py-2 font-medium text-accent' : !inStock ? 'text-text-muted' : ''
        }`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          {isLow && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              isLow ? 'bg-accent' : inStock ? 'bg-ok' : 'bg-text-muted'
            }`}
          />
        </span>
        {!inStock
          ? `Agotado${colorLabel}`
          : isLow
            ? `¡Quedan solo ${stock} unidades${colorLabel}!`
            : 'En stock'}
      </div>

      {/* Color: nombre (y herraje si el nombre lo trae) + muestras grandes */}
      {colors.length > 0 && (
        <div>
          <p className="mb-2 mt-4 text-[15px]">
            Color: <span className="text-text-muted">{selectedColor ?? ''}</span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-[9px] pl-1.5 pt-1.5">
            {colors.map((v) => {
              const active = labelKey(selectedColor) === labelKey(v.name);
              return (
                <button
                  key={v.name ?? 'unico'}
                  type="button"
                  onClick={() => handleSelectColor(v.name ?? '')}
                  title={v.name ?? 'Color'}
                  aria-label={`Color ${v.name ?? 'único'}`}
                  aria-pressed={active}
                  className={`relative h-8 w-8 rounded-full p-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,.12)] transition-transform ${
                    active
                      ? 'outline outline-1 outline-offset-[5px] outline-accent'
                      : 'hover:scale-110'
                  }`}
                  style={{ background: swatchBackground(v) }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Talla en botones (combos reales: la talla que no existe para el color queda apagada) */}
      {sizes.length > 0 && (
        <div>
          <p className="mb-2 mt-4 text-[15px]">Talla</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const active = selectedSize === size;
              const available =
                !hasComboSizes ||
                selectedColor === null ||
                variantsForColor(selectedColor).some((v) => labelKey(v.size) === labelKey(size));
              return (
                <button
                  key={size}
                  type="button"
                  disabled={!available}
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={active}
                  className={`min-h-11 min-w-[76px] border px-4 font-body text-[12.5px] font-medium uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? 'border-accent bg-accent text-white'
                      : available
                        ? 'border-line bg-white text-text hover:border-text'
                        : 'cursor-not-allowed border-line bg-white text-text-muted opacity-40 line-through'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ÚNICO botón sólido. El WhatsApp lo cubre el sello flotante. */}
      <div className="mt-[22px]">
        <button
          ref={addBtnRef}
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock}
          className="inline-flex min-h-[50px] w-full items-center justify-center bg-accent px-8 font-body text-[12.5px] font-medium uppercase tracking-[0.17em] text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {addLabel}
        </button>
      </div>

      <p className="mt-2.5 text-sm text-text-muted">{shippingNote}</p>
      <p className="mt-2 text-sm text-text-muted">
        Se despacha <span className="text-text">{dispatchDateShort(cutoffHour)}</span> · entrega
        estimada <span className="text-text">{deliveryRangeShort(deliveryOffset, cutoffHour)}</span>
      </p>

      {/* ¿Es para alguien especial? — conectada al carrito (setGift / isGift / giftMessage) */}
      <div className="my-[22px] bg-soft px-5 py-[22px] text-center">
        <svg className="mx-auto mb-2 h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
          <rect x="3" y="9" width="18" height="12" />
          <path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9zm0 0c2-4 6-4 6-1.5S15 9 12 9z" />
        </svg>
        <p className="mb-2 text-[15px]">¿Es para alguien especial?</p>
        <label className="flex cursor-pointer flex-col items-center gap-1.5 text-[15px]">
          <span className="inline-flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={giftOn}
              onChange={(e) => setGift(e.target.checked)}
              className="h-4 w-4 accent-[#4D0E12]"
            />
            Prepararla para regalo
          </span>
          <small className="text-[13px] text-text-muted">
            Sin precios dentro y tu mensaje escrito a mano. Sin costo.
          </small>
        </label>
        {giftOn && (
          <>
            <label htmlFor="gift-message" className="sr-only">Mensaje de regalo</label>
            <textarea
              id="gift-message"
              maxLength={180}
              value={giftMessage}
              onChange={(e) => setGift(true, e.target.value)}
              placeholder="Tu mensaje (máx. 180 caracteres)"
              className="mt-3 min-h-[74px] w-full resize-y border border-line bg-white p-2.5 text-[15px] text-text"
            />
            <p className="mt-1 text-right text-xs text-text-muted">{giftMessage.length}/180</p>
          </>
        )}
      </div>

      {product.description && <Description text={product.description} />}

      {/* Acordeones (details nativos, ref. .acc) */}
      <div className="mt-[22px] border-t border-line">
        {(product.detailDescription || (product.benefits ?? []).length > 0) && (
          <Accordion title="Características y detalles">
            {product.detailDescription && <p>{product.detailDescription}</p>}
            {(product.benefits ?? []).length > 0 && (
              <ul className="mt-2.5 list-none space-y-1.5 p-0">
                {(product.benefits ?? []).map((b) => (
                  <li key={b} className="font-mono text-[12.5px] uppercase leading-relaxed tracking-[0.06em]">
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </Accordion>
        )}
        {(product.commonUses ?? []).length > 0 && (
          <Accordion title="Usos comunes">
            <ul className="list-disc space-y-1 pl-[18px]">
              {(product.commonUses ?? []).map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </Accordion>
        )}
        <Accordion title="Qué incluye">
          {/* TODO(cliente): confirmar el contenido exacto de la caja por producto. */}
          <ul className="list-disc space-y-1 pl-[18px]">
            <li>La pieza LIVI en el color elegido</li>
            <li>Dust bag para guardarla</li>
            <li>Caja de regalo LIVI</li>
          </ul>
        </Accordion>
        <Accordion title="Envíos y cambios">
          {/* TODO(cliente): textos legales definitivos de envíos y cambios. */}
          <p>
            Servientrega a Guayaquil cuesta $3 y al resto del país $6,50
            {freeShippingThreshold > 0 ? `; gratis desde ${money(freeShippingThreshold)}` : ''}. Llega
            en 24 a 72 h hábiles. También puedes retirar en tienda sin costo de envío. Cambios dentro
            de 15 días si la pieza llega sin uso.
          </p>
        </Accordion>
        <Accordion title="Nuestra garantía">
          {/* TODO(cliente): términos reales de la garantía. */}
          <p>
            Cada pieza LIVI pasa por control de calidad en nuestro taller antes de salir. Si llega con
            un defecto de fabricación, la reparamos o reemplazamos sin costo dentro de los 30 días
            posteriores a la entrega.
          </p>
        </Accordion>
      </div>

      {/* Combina con (pairsWith real) */}
      {pairsWith.length > 0 && <PairsWith products={pairsWith} />}

      {/* Barra fija móvil (data-buybar oculta el sello de WhatsApp) */}
      <div
        data-buybar
        aria-hidden={!showBar}
        className={`fixed inset-x-0 bottom-0 z-[35] flex items-center gap-3.5 border-t border-line bg-white px-[var(--m)] pb-[calc(10px+env(safe-area-inset-bottom,0px))] pt-2.5 transition-transform duration-[260ms] ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none min-[960px]:hidden ${
          showBar ? 'translate-y-0' : 'translate-y-[110%]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="truncate font-heading text-base leading-[1.1]">
            {product.name}
            {selected?.name ? ` · ${selected.name}` : ''}
          </div>
          <div className="text-sm">
            {formatCurrency(discountedPrice)}
            {isLow && <span className="font-medium text-accent"> · quedan {stock}</span>}
          </div>
        </div>
        <button
          type="button"
          tabIndex={showBar ? 0 : -1}
          onClick={handleAddToCart}
          disabled={!inStock}
          className="inline-flex min-h-12 min-w-[46%] shrink-0 items-center justify-center whitespace-nowrap bg-accent px-[18px] font-body text-[12.5px] font-medium uppercase tracking-[0.17em] text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {inStock ? 'Añadir' : 'Agotado'}
        </button>
      </div>
    </div>
  );
}

/* Acordeón nativo <details>: "+" que gira a "×" al abrir. */
function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between py-[17px] font-body text-[12.5px] font-medium uppercase tracking-[0.15em] [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-xl leading-none transition-transform duration-[240ms] group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <div className="pb-4 text-[15px] text-text-muted">{children}</div>
    </details>
  );
}

/* Descripción con "Ver más": se corta a 3 líneas y se despliega en línea. */
function Description({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 140;
  return (
    <div>
      <p className={`mb-1 text-[15px] ${!expanded && isLong ? 'line-clamp-3' : ''}`}>{text}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="border-b border-accent pb-0.5 text-[15px] text-accent"
        >
          {expanded ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </div>
  );
}

/* "Combina con": rejilla de 2 columnas (ref. .pairs). Foto, nombre, precio y
   "Añadir" (quick-add del primer color con precio; si no hay, abre la ficha). */
function PairsWith({ products }: { products: Product[] }) {
  const addItem = useCartStore((s) => s.addItem);

  const quickAdd = (p: Product) => {
    const format = (p.formats ?? []).find((f) => f.price > 0);
    const price = Number(format?.price ?? p.minFormatPrice ?? p.price ?? 0);
    if (!format || price <= 0) {
      window.location.href = productUrl(p);
      return;
    }
    addItem({
      productId: p.id,
      variantId: String(format.id),
      name: p.name,
      variationName: format.name,
      image: format.imageUrl || p.image || '',
      price,
      quantity: 1,
      maxQty: Number(p.stock ?? 0) > 0 ? Number(p.stock) : undefined,
      stockAvailable: Number(p.stock ?? 0),
    });
    useCartStore.getState().setDrawerOpen(true);
    sonnerResponse(`${p.name} agregado al carrito.`, 'success');
  };

  return (
    <div className="mt-7">
      <h3 className="text-xl">Combina con</h3>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {products.slice(0, 4).map((p) => {
          const first = (p.formats ?? []).filter((f) => f.price > 0)[0];
          const price = Number(first?.price ?? p.minFormatPrice ?? p.price ?? 0);
          const img = first?.imageUrl || p.image || '';
          return (
            <div key={p.id} className="text-[13px]">
              <a href={productUrl(p)} className="block aspect-square overflow-hidden bg-card">
                {img && <FitImage src={img} alt="" loading="lazy" className="h-full w-full" />}
              </a>
              <a href={productUrl(p)} className="mt-2 block font-heading text-[15px] leading-tight no-underline">
                {p.name}
                {first?.name ? ` · ${first.name}` : ''}
              </a>
              <span>{formatCurrency(price)}</span>
              <br />
              <button
                type="button"
                onClick={() => quickAdd(p)}
                className="mt-1.5 border border-accent bg-white px-2.5 py-1.5 text-xs text-accent transition-colors hover:bg-soft"
              >
                Añadir
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
