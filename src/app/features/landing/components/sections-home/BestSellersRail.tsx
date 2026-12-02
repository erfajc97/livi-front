import { useCallback, useEffect, useRef, useState } from 'react';
import ProductCard from '@/app/features/product/components/ProductCard';
import ProductCardSkeleton from '@/app/components/UI/ProductCardSkeleton';
import { entryKey, type ColorEntry } from '@/app/features/product/components/productColors';
import { WRAP, SEC } from './homeHelpers';

interface Props {
  /** Tarjetas por color, ya ordenadas por `salesCount` real. */
  entries: ColorEntry[];
  isLoading?: boolean;
  /** Título de la sección (por defecto "Los más vendidos"). */
  title?: string;
  /** Enlace "Ver todo" (null lo oculta). */
  href?: string | null;
  id?: string;
}

/**
 * "Los más vendidos": riel con scroll-snap nativo — 4 tarjetas visibles
 * (3 en ≤1100 px, 1,4 en ≤700 px), barra de progreso y flecha siguiente.
 */
export default function BestSellersRail({ entries, isLoading = false, title = 'Los más vendidos', href = '/catalogo', id = 'mas-vendidos' }: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ width: 100, left: 0 });

  const sync = useCallback(() => {
    const r = railRef.current;
    if (!r || !r.scrollWidth) return;
    setThumb({ width: (r.clientWidth / r.scrollWidth) * 100, left: (r.scrollLeft / r.scrollWidth) * 100 });
  }, []);

  useEffect(() => {
    const r = railRef.current;
    if (!r) return;
    sync();
    r.addEventListener('scroll', sync, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(r);
    return () => {
      r.removeEventListener('scroll', sync);
      ro?.disconnect();
    };
  }, [sync, entries.length]);

  const next = () => {
    const r = railRef.current;
    if (!r) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const atEnd = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4;
    r.scrollTo({ left: atEnd ? 0 : r.scrollLeft + r.clientWidth * 0.92, behavior: reduce ? 'auto' : 'smooth' });
  };

  const overflowing = thumb.width < 99;
  const slide =
    'flex-[0_0_calc((100%-60px)/4)] snap-start max-[1100px]:flex-[0_0_calc((100%-40px)/3)] max-[700px]:flex-[0_0_72%]';

  return (
    <section className={SEC} aria-labelledby={id}>
      <div className={WRAP}>
        <div className="mb-[26px] flex items-baseline justify-between gap-5">
          <h2 id={id} className="text-[clamp(28px,2.6vw,38px)]">{title}</h2>
          {href && <a href={href} className="lnk on text-accent">Ver todo</a>}
        </div>

        <div className="relative">
          <div
            ref={railRef}
            className="flex gap-5 snap-x snap-mandatory overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {isLoading
              ? Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={slide}><ProductCardSkeleton /></div>
                ))
              : entries.map((e) => (
                  <div key={entryKey(e)} className={slide}>
                    <ProductCard product={e.product} initialVariantId={e.variantId} />
                  </div>
                ))}
          </div>

          {overflowing && (
            <button
              type="button"
              onClick={next}
              aria-label="Ver más productos"
              className="absolute right-0 top-[34%] z-[2] grid h-9 w-9 place-items-center border border-accent bg-white text-accent transition-colors hover:bg-soft max-[700px]:hidden"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="m9 5 7 7-7 7" /></svg>
            </button>
          )}
        </div>

        {overflowing && (
          <div className="relative mx-auto mt-[34px] h-0.5 max-w-[600px] bg-line" aria-hidden>
            <i
              className="absolute inset-y-0 bg-accent transition-[left,width] duration-200 motion-reduce:transition-none"
              style={{ left: `${thumb.left}%`, width: `${thumb.width}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
