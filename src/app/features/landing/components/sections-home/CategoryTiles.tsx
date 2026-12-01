import { WRAP, SEC } from './homeHelpers';

export interface CategoryTile {
  key: 'panaleras' | 'mochilas';
  title: string;
  href: string;
  image: string;
  alt: string;
}

/** Mosaicos de categoría (solo Pañaleras y Mochilas) con foto de producto real. */
export default function CategoryTiles({ tiles }: { tiles: CategoryTile[] }) {
  if (tiles.length === 0) return null;
  return (
    <section className={SEC} aria-label="Categorías">
      <div className={`${WRAP} grid gap-2.5 ${tiles.length > 1 ? 'min-[961px]:grid-cols-2' : ''}`}>
        {tiles.map((t) => (
          <a
            key={t.key}
            href={t.href}
            className="group/tile relative block aspect-[4/5] overflow-hidden text-white no-underline max-[960px]:aspect-[4/3] after:absolute after:inset-0 after:bg-[linear-gradient(transparent_55%,rgba(20,14,12,.45))] after:content-['']"
          >
            <img
              src={t.image}
              alt={t.alt}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[600ms] ease-livi group-hover/tile:scale-[1.03] motion-reduce:transition-none"
            />
            <div className="absolute inset-x-0 bottom-[34px] z-[1] text-center">
              <h3 className="text-[clamp(24px,2.2vw,32px)]">{t.title}</h3>
              <span className="border-b border-white pb-0.5 text-[15px]">Comprar</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
