import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import { productUrl as productUrlHelper } from '@/app/helpers/productUrl';
import { useCartStore, type CartItem } from '@/app/store/cart/cartStore';
import { sonnerResponse } from '@/app/helpers/sonnerResponse';
import { queryClient } from '@/app/lib/queryClient';
import { useLowStockThresholdQuery } from '@/app/tanstack-queries/settingsQuery';
import type { Product } from '@/app/types/global.types';
import FitImage from '@/app/components/FitImage';
import { getProductColors, swatchBackground } from './productColors';

interface ProductCardProps {
  product: Product;
  /** Color con el que arranca la tarjeta (una tarjeta por color). */
  initialVariantId?: string;
  /** `false` oculta la etiqueta del admin (bloques "La Olivia", "Completa el look"). */
  showLabel?: boolean;
}

/** Máximo de muestras visibles; el resto se resume en "+n". */
const MAX_SWATCHES = 6;

function ProductCardInner({ product, initialVariantId, showLabel = true }: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const { data: lowStockThreshold = 3 } = useLowStockThresholdQuery();

  // Galería del producto: [0] principal, [1] hover (cuando el color no trae fotos propias).
  const productImages = (product.images ?? [])
    .map((img: any) => (typeof img === 'string' ? img : img.url))
    .filter(Boolean)
    .filter((url, i, arr) => arr.indexOf(url) === i);
  const productImage = productImages[0] || product.image || product.imageUrl;

  // Colores reales (una muestra por color). Cambiar de color cambia foto y
  // precio aquí mismo, sin salir de la página.
  const colors = getProductColors(product);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    () => (colors.find((c) => c.variantId === initialVariantId) ?? colors[0])?.key ?? null,
  );
  const selected = colors.find((c) => c.key === selectedKey) ?? colors[0] ?? null;

  // Stock del color elegido si lo lleva; si no, el del producto.
  const stock = Number(selected?.stock ?? product.stock ?? 0);
  const hasStock = stock > 0;
  // "Últimas N": solo con stock y por debajo del umbral configurado en el admin.
  const isLowStock = hasStock && stock <= lowStockThreshold;

  const discount = product.discount ?? 0;
  const hasDiscount = discount > 0;
  const applyDiscount = (n: number) => (hasDiscount ? n * (1 - discount / 100) : n);

  const basePrice = Number(selected?.price ?? product.minFormatPrice ?? product.price ?? 0);
  const finalPrice = applyDiscount(basePrice);

  // Foto del color elegido; segunda foto (hover) si existe. Los colores sin
  // fotos propias caen a la galería del producto.
  const colorImages = selected?.images ?? [];
  const displayImage = colorImages[0] || selected?.imageUrl || productImage;
  const hoverImage = colorImages.length > 1 ? colorImages[1] : colorImages.length === 1 ? undefined : productImages[1];

  const visibleColors = colors.slice(0, MAX_SWATCHES);
  const extraColors = colors.length - visibleColors.length;

  const productUrl = productUrlHelper(product);
  // La ficha abre ya posicionada en el color elegido (salvo el primero).
  const detailUrl =
    selected && selected.variantId !== colors[0]?.variantId
      ? `${productUrl}?variant=${selected.variantId}`
      : productUrl;

  /** Item de carrito del color elegido en la tarjeta. */
  const buildCartItem = (): CartItem | null => {
    if (!selected || basePrice <= 0) return null;
    return {
      productId: product.id,
      variantId: String(selected.variantId),
      name: product.name,
      variationName: selected.name,
      image: displayImage || '',
      price: finalPrice,
      quantity: 1,
      maxQty: hasStock ? stock : undefined,
      stockAvailable: stock,
    };
  };

  const handleQuickAdd = () => {
    if (!hasStock) {
      window.location.href = detailUrl;
      return;
    }
    const item = buildCartItem();
    if (!item) {
      window.location.href = detailUrl;
      return;
    }
    addItem(item);
    sonnerResponse(
      `${product.name}${item.variationName ? ` · ${item.variationName}` : ''} añadido al carrito.`,
      'success',
    );
  };

  const imgCls = 'absolute inset-0 h-full w-full';

  return (
    <article className="group/card flex h-full flex-col">
      {/* Foto 4:5 sobre #F4F2ED; segunda foto al hover (fundido 400 ms). */}
      <div data-card-media className="relative aspect-[4/5] overflow-hidden bg-card">
        <a href={detailUrl} className="absolute inset-0 block" aria-label={`${product.name}${selected?.name ? ` en ${selected.name}` : ''}`}>
          {displayImage ? (
            <>
              <FitImage
                data-gallery-role="principal"
                src={displayImage}
                alt={`${product.name}${selected?.name ? ` en ${selected.name}` : ''}`}
                loading="lazy"
                className={imgCls}
              />
              {hoverImage && (
                <FitImage
                  data-gallery-role="hover"
                  src={hoverImage}
                  alt=""
                  aria-hidden
                  loading="lazy"
                  className={`${imgCls} pointer-events-none opacity-0 transition-opacity duration-[400ms] ease-livi group-hover/card:opacity-100 motion-reduce:transition-none`}
                />
              )}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-muted">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.75" aria-hidden>
                <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
          )}
        </a>

        {/* Etiqueta del admin ("Navidad", "Nuevo"): texto discreto arriba a la izquierda. */}
        {showLabel && product.label && (
          <span className="pointer-events-none absolute left-4 top-3.5 z-[1] font-body text-[11px] font-medium uppercase leading-[1.3] tracking-[0.16em] text-text-muted">
            {product.label}
          </span>
        )}

        {/* "Últimas N" (stock del color ≤ umbral): burgundy, arriba a la derecha. */}
        {isLowStock && (
          <span className="pointer-events-none absolute right-3 top-3 z-[2] bg-accent px-2 py-1.5 font-body text-[10.5px] font-medium uppercase leading-none tracking-[0.14em] text-white">
            Últimas {stock}
          </span>
        )}

        {/* Añadir al carrito: sobre la foto al hover; círculo "+" en móvil. */}
        <div className="absolute inset-x-3 bottom-3 z-[2] translate-y-1.5 opacity-0 transition-[opacity,transform] duration-[240ms] ease-livi focus-within:translate-y-0 focus-within:opacity-100 group-hover/card:translate-y-0 group-hover/card:opacity-100 motion-reduce:transition-none max-[700px]:inset-x-auto max-[700px]:right-2 max-[700px]:bottom-2 max-[700px]:translate-y-0 max-[700px]:opacity-100">
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={
              hasStock
                ? `Añadir ${product.name}${selected?.name ? ` ${selected.name}` : ''} al carrito`
                : `Ver ${product.name}`
            }
            className="btn-livi w-full !min-h-[42px] whitespace-nowrap !px-2 !text-[14px] !normal-case !tracking-normal max-[700px]:!h-[38px] max-[700px]:!min-h-[38px] max-[700px]:!w-[38px] max-[700px]:!rounded-full max-[700px]:!p-0 max-[700px]:!text-[22px] max-[700px]:!font-normal"
          >
            <span className="max-[700px]:hidden">{hasStock ? 'Añadir al carrito' : 'Ver producto'}</span>
            <span aria-hidden className="hidden max-[700px]:inline">+</span>
          </button>
        </div>
      </div>

      {/* Nombre en fuente de títulos, precio burgundy y muestras de color. */}
      <h3 className="mt-3.5 text-[19px] [-webkit-text-stroke:0.015em_currentColor]">
        <a href={detailUrl} className="no-underline">
          {product.name}
        </a>
      </h3>

      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 font-body text-[15px] text-accent">
        {hasDiscount && (
          <span className="text-text-muted line-through">{formatCurrency(basePrice)}</span>
        )}
        <span>{formatCurrency(finalPrice)}</span>
        {hasDiscount && <span className="text-[12px] tracking-[0.04em]">-{discount}%</span>}
        {!hasStock && <span className="text-[12px] uppercase tracking-[0.12em] text-text-muted">Sin stock</span>}
      </div>

      {visibleColors.length > 1 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-[9px]" role="group" aria-label="Color">
          {visibleColors.map((c) => {
            const isSelected = selected?.key === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedKey(c.key)}
                aria-label={c.name ?? 'Color único'}
                aria-pressed={isSelected}
                title={c.name ?? 'Color'}
                className={`relative h-[22px] w-[22px] rounded-full p-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] ${
                  isSelected ? 'after:absolute after:-inset-1 after:rounded-full after:border after:border-accent after:content-[""]' : ''
                }`}
                style={{ background: swatchBackground(c) }}
              />
            );
          })}
          {extraColors > 0 && (
            <a
              href={detailUrl}
              aria-label="Ver todos los colores"
              className="font-body text-[12px] tracking-[0.06em] text-text-muted transition-colors hover:text-text"
            >
              +{extraColors}
            </a>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * La tarjeta se usa en islands con y sin proveedor (p. ej. carruseles de la
 * ficha): se envuelve con el cliente singleton, así `useLowStockThresholdQuery`
 * siempre tiene contexto y comparte caché con el resto de la página.
 */
export default function ProductCard(props: ProductCardProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ProductCardInner {...props} />
    </QueryClientProvider>
  );
}
