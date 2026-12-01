import { useEffect, useRef, useState } from 'react';
import FitImage from '@/app/components/FitImage';

interface ProductGalleryGridProps {
  images: string[];
  name: string;
  colorName?: string;
}

/** Punto de quiebre del prototipo: >= 960px galería en rejilla, < 960px carrusel. */
const DESKTOP_QUERY = '(min-width: 960px)';
const ZOOM_DELAY_MS = 200;
const ZOOM_SCALE = 1.4;

/**
 * Galería de la ficha (ref. prototipo .gal / .dots).
 * - Escritorio: 4 fotos en 2 columnas, tiles 4:5 sobre #F4F2ED; al pasar el
 *   puntero 200 ms la foto se amplía 1,4× siguiendo el puntero.
 * - Móvil: carrusel a pantalla completa (scroll-snap) con indicadores de línea.
 */
export default function ProductGalleryGrid({ images, name, colorName }: ProductGalleryGridProps) {
  const list = images.filter(Boolean).slice(0, 4);
  const trackRef = useRef<HTMLDivElement>(null);
  const zoomTimer = useRef<ReturnType<typeof setTimeout>>();
  const [idx, setIdx] = useState(0);

  // Al cambiar de color cambia la lista de fotos: volver a la primera.
  useEffect(() => {
    setIdx(0);
    trackRef.current?.scrollTo({ left: 0 });
  }, [images]);

  useEffect(() => () => clearTimeout(zoomTimer.current), []);

  const onScroll = () => {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };

  // Zoom solo en escritorio (en móvil el gesto es el swipe del carrusel).
  const zoomEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!window.matchMedia(DESKTOP_QUERY).matches) return;
    const img = e.currentTarget.querySelector('img');
    if (!img) return;
    clearTimeout(zoomTimer.current);
    zoomTimer.current = setTimeout(() => {
      img.style.transform = `scale(${ZOOM_SCALE})`;
    }, ZOOM_DELAY_MS);
  };
  const zoomMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const img = e.currentTarget.querySelector('img');
    if (!img) return;
    const b = e.currentTarget.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - b.left) / b.width) * 100}% ${((e.clientY - b.top) / b.height) * 100}%`;
  };
  const zoomLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    clearTimeout(zoomTimer.current);
    const img = e.currentTarget.querySelector('img');
    if (img) img.style.transform = '';
  };

  if (list.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-card text-text-muted">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.75" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative max-[959px]:-mx-[var(--m)]">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[960px]:grid min-[960px]:snap-none min-[960px]:grid-cols-2 min-[960px]:gap-2.5 min-[960px]:overflow-visible"
      >
        {list.map((src, i) => (
          <div
            key={`${src}-${i}`}
            onMouseEnter={zoomEnter}
            onMouseMove={zoomMove}
            onMouseLeave={zoomLeave}
            className="relative aspect-[4/5] w-full shrink-0 basis-full snap-start overflow-hidden bg-card min-[960px]:basis-auto min-[960px]:cursor-zoom-in [&_img]:transition-transform [&_img]:duration-[350ms] [&_img]:ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:[&_img]:transition-none"
          >
            <FitImage
              src={src}
              alt={`${name}${colorName ? ` en ${colorName}` : ''}, foto ${i + 1}`}
              loading={i < 2 ? 'eager' : 'lazy'}
              draggable={false}
              className="h-full w-full select-none"
            />
          </div>
        ))}
      </div>

      {/* Indicadores de línea — solo móvil (ref. .dots) */}
      {list.length > 1 && (
        <div className="pointer-events-none absolute inset-x-[var(--m)] bottom-3.5 flex justify-center gap-1.5 min-[960px]:hidden" aria-hidden>
          {list.map((_, i) => (
            <i
              key={i}
              className={`h-0.5 max-w-[34px] flex-1 ${idx === i ? 'bg-accent' : 'bg-ink/25'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
