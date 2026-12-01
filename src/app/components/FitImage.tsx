import { useCallback, useEffect, useRef, useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

/**
 * Foto de producto que siempre cabe bien en su tile.
 *
 * - Foto con proporción parecida al tile → `object-cover` (llena el tile, se
 *   ve editorial, sin barras).
 * - Foto con proporción muy distinta (capturas, imágenes apaisadas o muy
 *   altas) → `object-contain` centrada sobre el fondo del tile, para que no
 *   se corte nada.
 *
 * Mide contra el contenedor directo (`parentElement`), así que sirve igual en
 * tiles de aspecto fijo y en carruseles de alto libre. Por defecto (SSR, antes
 * de medir) usa `cover`, igual que antes.
 */
const TOLERANCE = 0.22; // desvío relativo permitido antes de pasar a contain

interface FitImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Clases extra; el ajuste (cover/contain) y el centrado los pone el componente. */
  className?: string;
  /** Proporción (ancho/alto) del tile cuando la define la propia imagen
   *  (p. ej. `aspect-[3/4]`) y no el contenedor. */
  fitRatio?: number;
}

export default function FitImage({ className = '', fitRatio, onLoad, ...rest }: FitImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [contain, setContain] = useState(false);

  const measure = useCallback(() => {
    const img = ref.current;
    const box = img?.parentElement;
    if (!img || !box || !img.naturalWidth || !img.naturalHeight) return;
    let boxRatio = fitRatio;
    if (!boxRatio) {
      const boxW = box.clientWidth;
      const boxH = box.clientHeight;
      if (!boxW || !boxH) return;
      boxRatio = boxW / boxH;
    }
    const imgRatio = img.naturalWidth / img.naturalHeight;
    setContain(Math.abs(imgRatio - boxRatio) / boxRatio > TOLERANCE);
  }, [fitRatio]);

  // La imagen SSR puede cargar antes de hidratar: onLoad ya no dispara.
  useEffect(() => {
    if (ref.current?.complete) measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, rest.src]);

  return (
    <img
      {...rest}
      ref={ref}
      onLoad={(e) => {
        measure();
        onLoad?.(e);
      }}
      className={`${className} ${contain ? 'object-contain object-center' : 'object-cover'}`}
    />
  );
}
