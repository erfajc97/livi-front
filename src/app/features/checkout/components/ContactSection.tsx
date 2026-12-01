import { CO_FIELD, CO_LABEL, CO_LINK } from './fieldClasses';
import type { CustomerFormData } from '../types';

interface ContactSectionProps {
  customer: CustomerFormData;
  onChange: (field: keyof CustomerFormData, value: string) => void;
  /** Con sesión no se ofrece el bloque invitado / crear cuenta. */
  isAuthenticated: boolean;
  onLogin: () => void;
  /** Primer problema de los datos; se muestra solo si el cliente ya empezó a llenarlos. */
  error?: string | null;
}

/**
 * Paso 2 · Tus datos: quién recibe el pedido y a qué correo llega el detalle.
 * Se compra como invitado: la cuenta es opcional.
 */
export default function ContactSection({
  customer,
  onChange,
  isAuthenticated,
  onLogin,
  error,
}: ContactSectionProps) {
  return (
    <div>
      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="co-name" className={CO_LABEL}>Nombres</label>
          <input id="co-name" type="text" autoComplete="given-name" value={customer.name}
            onChange={(e) => onChange('name', e.target.value)} className={CO_FIELD} required />
        </div>
        <div>
          <label htmlFor="co-lastname" className={CO_LABEL}>Apellidos</label>
          <input id="co-lastname" type="text" autoComplete="family-name" value={customer.lastName}
            onChange={(e) => onChange('lastName', e.target.value)} className={CO_FIELD} required />
        </div>
        <div>
          <label htmlFor="co-cedula" className={CO_LABEL}>Cédula o RUC (opcional)</label>
          <input id="co-cedula" type="text" inputMode="numeric" autoComplete="off" maxLength={13}
            value={customer.cedula} onChange={(e) => onChange('cedula', e.target.value)} className={CO_FIELD} />
        </div>
        <div>
          <label htmlFor="co-phone" className={CO_LABEL}>Teléfono / WhatsApp</label>
          <input id="co-phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={10}
            placeholder="09…" value={customer.phone}
            onChange={(e) => onChange('phone', e.target.value)} className={CO_FIELD} required />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-email" className={CO_LABEL}>Correo</label>
          <input id="co-email" type="email" autoComplete="email" value={customer.email}
            onChange={(e) => onChange('email', e.target.value)} className={CO_FIELD} required />
        </div>
      </div>

      {error && (
        <p className="mt-3 font-body text-[13px] text-accent" role="alert">{error}</p>
      )}

      {!isAuthenticated && (
        <p className="mt-3 font-body text-sm text-text-muted">
          Compras como invitado.{' '}
          <button type="button" onClick={onLogin} className={CO_LINK}>
            ¿Tienes cuenta?
          </button>
        </p>
      )}
    </div>
  );
}
