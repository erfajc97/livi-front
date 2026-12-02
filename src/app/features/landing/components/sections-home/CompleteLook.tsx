import ProductCard from '@/app/features/product/components/ProductCard';
import { expandByColor, entryKey } from '@/app/features/product/components/productColors';
import type { Product } from '@/app/types/global.types';
import { WRAP, SEC } from './homeHelpers';

/**
 * "Completa el look": foto de la familia LIVI + una pieza de cada categoría
 * (la más vendida de pañaleras y de mochilas), con datos reales.
 */
interface LookProps {
  products: Product[];
  /** Personalizados desde el admin (sección tipo "look"). */
  title?: string;
  body?: string | null;
  imageUrl?: string | null;
}

export default function CompleteLook({ products, title = 'Completa el look', body, imageUrl }: LookProps) {
  const entries = products
    .map((p) => expandByColor([p])[0])
    .filter(Boolean)
    .slice(0, 4);
  if (entries.length === 0) return null;

  const names = entries.map((e) => e.product.name);
  const autoCopy =
    names.length === 2
      ? `Ella con la ${names[0]}; él con la ${names[1]}. Las dos con dust bag, correas para coche y caja de regalo.`
      : `La ${names[0]}, con dust bag, correas para coche y caja de regalo.`;

  const copy = body?.trim() ? body : autoCopy;

  return (
    <section className={`${SEC} bg-soft`} aria-labelledby="completa-el-look">
      <div className={`${WRAP} grid items-center gap-[clamp(20px,3vw,40px)] min-[961px]:grid-cols-[1.2fr_1fr]`}>
        <div>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              className="aspect-[16/11] w-full object-cover max-[700px]:aspect-[4/5]"
            />
          ) : (
            <picture>
              <source media="(max-width:700px)" srcSet="/brand/01-marca-familia-m.webp" />
              <img
                src="/brand/01-marca-familia-d.webp"
                alt="Pareja con las piezas LIVI: pañalera y mochila de cuero"
                loading="lazy"
                className="aspect-[16/11] w-full object-cover max-[700px]:aspect-[4/5]"
              />
            </picture>
          )}
        </div>
        <div>
          <h2 id="completa-el-look" className="text-[clamp(28px,2.6vw,38px)]">{title}</h2>
          <p className="mb-1.5 mt-3.5">{copy}</p>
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
