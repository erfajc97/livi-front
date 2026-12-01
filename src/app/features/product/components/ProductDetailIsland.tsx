import { useState, useMemo } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import ProductPurchaseOptions from './ProductPurchaseOptions';
import ProductGalleryGrid from './ProductGalleryGrid';
import ProductFeatures from './ProductFeatures';
import type { Product, ProductVariant } from '@/app/types/global.types';

interface ProductDetailIslandProps {
  product: Product;
  /** Productos "Combina con" resueltos en el servidor (bajo los acordeones). */
  pairsWith?: Product[];
}

/**
 * Island raíz del detalle: necesita AppProviders porque dentro se usan queries
 * de TanStack (días de entrega, umbral de stock bajo, envío gratis…).
 */
export default function ProductDetailIsland(props: ProductDetailIslandProps) {
  return (
    <AppProviders>
      <ProductDetailContent {...props} />
    </AppProviders>
  );
}

const toUrl = (img: any): string | undefined => (typeof img === 'string' ? img : img?.url);

function ProductDetailContent({ product, pairsWith }: ProductDetailIslandProps) {
  // Default: primera variante — la galería arranca con SUS fotos (las que el
  // admin subió a la variante), no con las genéricas del producto.
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    () => product.variants?.[0] ?? null,
  );

  // Con variante elegida y con fotos, se muestran las suyas; si no, las del producto.
  const galleryImages = useMemo(() => {
    if (selectedVariant?.images && selectedVariant.images.length > 0) {
      return selectedVariant.images.map(toUrl).filter(Boolean) as string[];
    }
    return product.images?.length
      ? (product.images.map(toUrl).filter(Boolean) as string[])
      : [product.image ?? product.imageUrl].filter((img): img is string => Boolean(img));
  }, [selectedVariant, product.images, product.image, product.imageUrl]);

  return (
    <div style={{ ['--m' as string]: 'clamp(18px, 3.6vw, 40px)' }}>
      {/* En 768–959 px la barra fija inferior tapa el sello de WhatsApp (el
          sello solo se oculta por debajo de 768): se sube por encima de ella. */}
      <style>{`@media (min-width:768px) and (max-width:959px){body:has([data-buybar]) .lseal{bottom:84px !important}}`}</style>

      {/* Izquierda: galería · Derecha: panel de compra sticky (top 104px) */}
      <div className="mx-auto max-w-[1440px] px-[var(--m)]">
        <div className="grid grid-cols-1 items-start gap-[clamp(24px,3vw,40px)] min-[960px]:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <ProductGalleryGrid
            images={galleryImages}
            name={product.name}
            colorName={selectedVariant?.name}
          />
          <div className="min-[960px]:sticky min-[960px]:top-[104px] min-[960px]:max-h-[calc(100svh-120px)] min-[960px]:overflow-y-auto min-[960px]:pb-8 min-[960px]:[scrollbar-width:none] min-[960px]:[&::-webkit-scrollbar]:hidden max-[959px]:pt-5">
            <ProductPurchaseOptions
              product={product}
              selectedVariant={selectedVariant}
              onVariantChange={setSelectedVariant}
              pairsWith={pairsWith}
            />
          </div>
        </div>
      </div>

      <ProductFeatures
        product={product}
        images={galleryImages}
        colorName={selectedVariant?.name}
      />
    </div>
  );
}
