/**
 * Clases del checkout según el prototipo (.f label / .f input / .ob).
 * Solo tokens de src/styles/global.css: nada de colores sueltos.
 */

/** Rótulo de campo. */
export const CO_LABEL = 'block font-body text-[13px] text-text-muted';

/** Caja de texto / select: recuadro de 48 px con hairline, sin radio. */
export const CO_FIELD =
  'mt-1.5 block min-h-12 w-full border border-line bg-white px-3.5 font-body text-base text-ink placeholder:text-text-muted/70 focus:border-accent focus:outline-none';

/** Enlace subrayado discreto ("Cambiar", "¿Tienes cuenta?"). */
export const CO_LINK =
  'cursor-pointer border-0 bg-transparent p-0 font-body text-[13px] text-text-muted underline underline-offset-2 transition-colors hover:text-accent';

/** Aviso en burgundy bajo el botón ("Para confirmar falta: …"). */
export const CO_MISS = 'mt-2.5 font-body text-[13px] text-accent';
