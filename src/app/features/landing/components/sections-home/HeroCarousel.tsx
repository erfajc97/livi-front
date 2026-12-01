import { useCallback, useEffect, useRef, useState } from 'react';
import type { Banner } from '@/app/types/global.types';
import { resolveBannerMedia } from '@/app/helpers/bannerMedia';

/** Cada cuántos ms avanza sola la portada. */
const AUTOPLAY_MS = 6500;

interface Slide {
  key: string;
  src: string;
  mobileSrc: string | null;
  isVideo: boolean;
  poster: string | null;
  alt: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  link?: string;
}

/** Portada de respaldo si el admin aún no publicó banners. */
const FALLBACK: Slide = {
  key: 'fallback',
  src: '/brand/hero-d.webp',
  mobileSrc: '/brand/hero-m.webp',
  isVideo: false,
  poster: null,
  alt: 'Mujer con una pañalera LIVI de cuero al hombro',
  title: 'La pañalera que no lo parece',
  subtitle: 'Cuero genuino, hecho a mano en Ecuador.',
  buttonText: 'Comprar ahora',
  link: '/catalogo',
};

function toSlides(banners: Banner[]): Slide[] {
  const slides = banners
    .map((b, i): Slide | null => {
      const media = resolveBannerMedia(b, b.title || 'LIVI');
      if (!media) return null;
      return {
        key: String(b.id ?? i),
        src: media.src,
        mobileSrc: media.mobileImage,
        isVideo: media.isVideo,
        poster: media.poster,
        alt: media.alt,
        title: b.title,
        subtitle: b.subtitle,
        buttonText: b.buttonText,
        link: b.link,
      };
    })
    .filter((s): s is Slide => s !== null);
  return slides.length ? slides : [FALLBACK];
}

/**
 * Carrusel de portada: scroll-snap nativo, flechas, puntos y autoplay cada
 * 6,5 s (se pausa con el cursor encima o el foco dentro). El título, subtítulo
 * y botón vienen del admin y se pintan como HTML, nunca dentro de la imagen.
 */
export default function HeroCarousel({ banners }: { banners: Banner[] }) {
  const slides = toSlides(banners);
  const count = slides.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const current = useCallback(() => {
    const el = trackRef.current;
    return el && el.clientWidth ? Math.round(el.scrollLeft / el.clientWidth) : 0;
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const el = trackRef.current;
      if (!el) return;
      const target = ((i % count) + count) % count;
      el.scrollTo({ left: target * el.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    },
    [count, reduceMotion],
  );

  // Puntos: siguen al scroll real (también cuando se desliza con el dedo).
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setIndex(current()));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [current]);

  // Autoplay: con una sola portada o con "reducir movimiento" no se activa.
  useEffect(() => {
    if (count < 2 || reduceMotion) return;
    const id = window.setInterval(() => {
      if (paused.current || document.hidden) return;
      goTo(current() + 1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, reduceMotion, goTo, current]);

  // Con "reducir movimiento" los videos quedan en su póster.
  useEffect(() => {
    if (!reduceMotion) return;
    trackRef.current?.querySelectorAll('video').forEach((v) => v.pause());
  }, [reduceMotion]);

  const arrowCls =
    'absolute top-1/2 z-[2] grid h-[34px] w-[34px] -translate-y-1/2 place-items-center rounded-full bg-white/75 text-ink transition-colors hover:bg-white max-[700px]:hidden';

  return (
    <section
      className="relative bg-[#d9d3c8]"
      aria-roledescription="carrusel"
      aria-label="Portada"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocusCapture={() => (paused.current = true)}
      onBlurCapture={() => (paused.current = false)}
    >
      <div ref={trackRef} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, i) => (
          <div
            key={s.key}
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${count}`}
            className="relative grid h-[min(84svh,820px)] min-h-[520px] flex-[0_0_100%] snap-start place-items-center text-center text-white after:absolute after:inset-0 after:bg-[linear-gradient(rgba(20,14,12,.08),rgba(20,14,12,.32))] after:content-['']"
          >
            {s.isVideo ? (
              <video
                className="absolute inset-0 h-full w-full object-cover"
                src={s.src}
                poster={s.poster ?? undefined}
                autoPlay={!reduceMotion}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={s.alt}
              />
            ) : (
              <picture>
                {s.mobileSrc && <source media="(max-width:700px)" srcSet={s.mobileSrc} />}
                <img
                  src={s.src}
                  alt={s.alt}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  // React 18 solo reconoce el atributo en minúsculas.
                  {...(i === 0 ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
                />
              </picture>
            )}
            <div className="relative z-[1] max-w-[760px] px-5">
              <h2 className="text-[clamp(38px,4.6vw,64px)] [text-shadow:0_1px_18px_rgba(0,0,0,.25)]">{s.title}</h2>
              {s.subtitle && (
                <p className="mb-[26px] mt-3.5 font-heading text-[clamp(17px,1.5vw,21px)] leading-[1.4] [text-shadow:0_1px_12px_rgba(0,0,0,.3)]">
                  {s.subtitle}
                </p>
              )}
              {s.link && (
                <a href={s.link} className="btn-livi btn-livi--light mt-3.5">
                  {s.buttonText || 'Ver más'}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button type="button" className={`${arrowCls} left-5`} aria-label="Anterior" onClick={() => goTo(current() - 1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <button type="button" className={`${arrowCls} right-5`} aria-label="Siguiente" onClick={() => goTo(current() + 1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="m9 5 7 7-7 7" /></svg>
          </button>
          <div className="absolute bottom-[22px] left-1/2 z-[2] flex -translate-x-1/2 gap-2 rounded-xl bg-black/20 px-2.5 py-1.5">
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-label={`Diapositiva ${i + 1}`}
                aria-current={index === i}
                onClick={() => goTo(i)}
                className={`h-[7px] w-[7px] rounded-full p-0 ${index === i ? 'bg-white' : 'bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
