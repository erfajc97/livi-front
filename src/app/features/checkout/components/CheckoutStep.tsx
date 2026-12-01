import type { ReactNode } from 'react';
import { CO_LINK } from './fieldClasses';

interface CheckoutStepProps {
  n: 1 | 2 | 3;
  title: string;
  /** Paso actual del flujo. */
  current: 1 | 2 | 3;
  /** Resumen que se muestra al cerrarse el paso. */
  summary?: ReactNode;
  onEdit: (n: 1 | 2 | 3) => void;
  children: ReactNode;
}

/**
 * Paso del checkout: abierto muestra su formulario; al cerrarse (paso actual
 * mayor) queda en una línea de resumen con "Cambiar".
 */
export default function CheckoutStep({ n, title, current, summary, onEdit, children }: CheckoutStepProps) {
  const done = current > n;
  const open = current === n;
  const headingId = `co-step-${n}`;

  return (
    <section className="border-t border-line py-[22px]" aria-labelledby={headingId}>
      <h3 id={headingId} className="flex items-baseline gap-3.5 font-heading text-2xl">
        <span className="font-body text-sm font-medium text-accent [-webkit-text-stroke:0]">{n}</span>
        {title}
        {done && (
          <span className="ml-auto font-body text-[15px] font-medium text-ok [-webkit-text-stroke:0]" role="img" aria-label="Paso completo">
            ✓
          </span>
        )}
      </h3>
      {done && (
        <p className="mt-1.5 font-body text-sm text-text-muted">
          {summary}{' '}
          <button type="button" className={CO_LINK} onClick={() => onEdit(n)}>
            Cambiar
          </button>
        </p>
      )}
      {open && children}
    </section>
  );
}

interface OptionButtonProps {
  pressed: boolean;
  title: string;
  hint?: ReactNode;
  /** Texto a la derecha (precio del método). */
  aside?: ReactNode;
  onClick: () => void;
}

/** Opción grande seleccionable (.ob del prototipo): envío/retiro, método de pago. */
export function OptionButton({ pressed, title, hint, aside, onClick }: OptionButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`block min-h-[74px] w-full border bg-white px-[18px] py-4 text-left transition-colors ${
        pressed
          ? 'border-accent shadow-[inset_0_0_0_1px_var(--color-accent)]'
          : 'border-line hover:border-text-muted'
      }`}
    >
      <span className="flex items-baseline justify-between gap-3">
        <b className="block font-body font-medium text-ink">{title}</b>
        {aside && <span className="shrink-0 font-body text-sm text-ink">{aside}</span>}
      </span>
      {hint && <span className="block font-body text-sm text-text-muted">{hint}</span>}
    </button>
  );
}
