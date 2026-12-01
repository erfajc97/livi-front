import ProductCard from '@/app/features/product/components/ProductCard';
import { expandByColor, entryKey } from '@/app/features/product/components/productColors';
import type { Product } from '@/app/types/global.types';
import { WRAP, SEC, galleryOf, summarize } from './homeHelpers';

/**
 * Bloque "modelo": el producto destacado real (el más vendido de la API) con
 * una foto grande y dos tarjetas de sus colores.
 */
export default function ModelBlock({ product }: { product: Product }) {
  const gallery = galleryOf(product);
  const big = gallery[2] ?? gallery[1] ?? gallery[0];
  const entries = expandByColor([product]).slice(0, 2);
  const copy = summarize(product.detailDescription || product.description);

  return (
    <section className={SEC} aria-labelledby="modelo-destacado">
      <div className={`${WRAP} grid items-start gap-[clamp(20px,3vw,40px)] min-[961px]:grid-cols-[1fr_1.15fr]`}>
        {big && (
          <div>
            <img src={big} alt={product.name} loading="lazy" className="aspect-[4/5] w-full bg-card object-cover" />
          </div>
        )}
        <div>
          <h2 id="modelo-destacado" className="mb-[18px] mt-2.5 text-[clamp(28px,2.6vw,38px)]">{product.name}</h2>
          {copy && <p className="max-w-[420px]">{copy}</p>}
          <div className="mt-5 grid grid-cols-2 gap-5">
            {entries.map((e) => (
              <ProductCard key={entryKey(e)} product={e.product} initialVariantId={e.variantId} showLabel={false} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
