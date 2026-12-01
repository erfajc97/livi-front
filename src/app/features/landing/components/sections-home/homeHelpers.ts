import type { Product } from '@/app/types/global.types';

/** Contenedor del prototipo: máx. 1440 px, márgenes clamp(18px, 3.6vw, 40px). */
export const WRAP = 'mx-auto w-full max-w-[1440px] px-[clamp(18px,3.6vw,40px)]';
/** Respiro vertical de sección (`.sec` del prototipo). */
export const SEC = 'py-[clamp(48px,6vw,88px)]';

/** URLs de la galería de un producto, en el orden del admin. */
export function galleryOf(p: Product): string[] {
  const list = (p.images ?? [])
    .map((i: any) => (typeof i === 'string' ? i : i?.url))
    .filter(Boolean) as string[];
  const fallback = p.image || p.imageUrl;
  return list.length ? list : fallback ? [fallback] : [];
}

/** Texto plano y corto (corta en frase) para describir un producto. */
export function summarize(text: string | undefined, max = 280): string {
  const plain = (text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
  return stop > max * 0.5 ? cut.slice(0, stop + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}
