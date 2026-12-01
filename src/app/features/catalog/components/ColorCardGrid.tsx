import ProductCard from '@/app/features/product/components/ProductCard';
import { expandByColor, entryKey } from '@/app/features/product/components/productColors';
import type { Product } from '@/app/types/global.types';

/**
 * Grilla de tarjetas "una por color" (4 / 3 / 2 columnas, cortes 1100 y 700).
 * Sirve para páginas que ya traen sus productos del servidor (p. ej. /regalos).
 */
export default function ColorCardGrid({ products }: { products: Product[] }) {
  const entries = expandByColor(products);
  if (entries.length === 0) {
    return <p className="py-12 text-center font-body text-text-muted">Pronto habrá piezas para regalar.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-9 min-[701px]:grid-cols-3 min-[1101px]:grid-cols-4 max-[700px]:gap-x-3 max-[700px]:gap-y-7">
      {entries.map((e) => (
        <ProductCard key={entryKey(e)} product={e.product} initialVariantId={e.variantId} />
      ))}
    </div>
  );
}
