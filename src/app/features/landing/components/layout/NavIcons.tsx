/** Iconos de la cabecera (trazo 1.4, 20 px) — mismos del prototipo. */
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  'aria-hidden': true,
} as const;

export const IconMenu = () => (
  <svg {...base}><path d="M3 7h18M3 12h18M3 17h18" /></svg>
);
export const IconSearch = () => (
  <svg {...base}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
);
export const IconUser = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3.2" /><path d="M6.5 18.2a6.5 6.5 0 0 1 11 0" /></svg>
);
export const IconBag = () => (
  <svg {...base}><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const IconClose = () => (
  <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
);

/** Clase común de los botones-icono de 40 px. */
export const ICON_BTN =
  'relative inline-flex h-10 w-10 items-center justify-center border-0 bg-transparent p-0 text-current [&_svg]:h-5 [&_svg]:w-5';
