import { formatCurrency } from '@/app/helpers/formatCurrency';
import { OptionButton } from './CheckoutStep';
import type { PaymentMethod } from '../types';

interface PaymentSectionProps {
  selected: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
  /** Recargo Payphone ya calculado (se muestra al elegir tarjeta). */
  surcharge: number;
  termsAccepted: boolean;
  onTermsChange: (accepted: boolean) => void;
}

/**
 * Paso 3 · ¿Cómo pagas?: transferencia (los datos de la cuenta salen al
 * confirmar) o tarjeta por Payphone con 6 % de recargo, más los términos.
 */
export default function PaymentSection({
  selected,
  onSelect,
  surcharge,
  termsAccepted,
  onTermsChange,
}: PaymentSectionProps) {
  return (
    <div>
      <div className="my-4 grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Método de pago">
        <OptionButton
          pressed={selected === 'TRANSFERENCIA'}
          title="Transferencia"
          hint="Pichincha, Guayaquil o Produbanco"
          onClick={() => onSelect('TRANSFERENCIA')}
        />
        <OptionButton
          pressed={selected === 'PAYPHONE'}
          title="Tarjeta · Payphone"
          hint="Recargo del 6 %"
          onClick={() => onSelect('PAYPHONE')}
        />
      </div>

      <p className="font-body text-sm text-text-muted" aria-live="polite">
        {selected === 'TRANSFERENCIA' && 'Al confirmar te mostramos los datos de la cuenta.'}
        {selected === 'PAYPHONE' && (surcharge > 0
          ? `Se suma ${formatCurrency(surcharge)} de recargo.`
          : 'Se suma el 6 % de recargo por pago con tarjeta.')}
      </p>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 font-body text-sm">
        <input
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => onTermsChange(e.target.checked)}
          className="mt-0.5 h-[19px] w-[19px] shrink-0 accent-accent"
        />
        <span>
          Acepto los{' '}
          <a href="/terminos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-accent">términos</a>
          {' '}y la{' '}
          <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-accent">política de privacidad</a>.
        </span>
      </label>
    </div>
  );
}
