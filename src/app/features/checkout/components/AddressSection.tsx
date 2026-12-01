import SearchableSelect from '@/app/components/UI/SearchableSelect';
import { PROVINCE_NAMES, cantonsOf, ALL_CANTONS } from '@/app/data/ecuadorLocations';
import { CO_FIELD, CO_LABEL } from './fieldClasses';
import { OptionButton } from './CheckoutStep';
import type { CustomerFormData } from '../types';
import type { Address } from '@/app/features/profile/types';

interface AddressSectionProps {
  customer: CustomerFormData;
  onChange: (field: keyof CustomerFormData, value: string) => void;
  /** Direcciones guardadas del usuario (REQ-062); vacío si es guest. */
  savedAddresses?: Address[];
  /** Dirección aplicada al formulario; null = "nueva dirección" a mano. */
  selectedAddressId?: string | null;
  onSelectAddress?: (id: string | null) => void;
  /** Texto del costo de envío ya resuelto (Gratis / $3.00) o null si falta ciudad. */
  shippingNote?: string | null;
}

/**
 * Paso 1 (envío): provincia, ciudad, dirección y referencia. Con sesión, arriba
 * va el selector de direcciones guardadas (la predeterminada ya viene aplicada).
 */
export default function AddressSection({
  customer,
  onChange,
  savedAddresses = [],
  selectedAddressId = null,
  onSelectAddress,
  shippingNote,
}: AddressSectionProps) {
  const showSaved = savedAddresses.length > 0 && onSelectAddress != null;

  return (
    <div>
      {showSaved && (
        <div className="mb-5">
          <p className={`${CO_LABEL} mb-2`}>Usa una dirección guardada</p>
          <div className="flex flex-col gap-2.5">
            {savedAddresses.map((addr) => (
              <OptionButton
                key={addr.id}
                pressed={selectedAddressId === addr.id}
                title={addr.isDefault ? `${addr.alias} · Predeterminada` : addr.alias}
                hint={`${addr.direccion}, ${addr.ciudad}`}
                onClick={() => onSelectAddress?.(addr.id)}
              />
            ))}
            <OptionButton
              pressed={selectedAddressId === null}
              title="Otra dirección"
              hint="Escribir los datos a mano"
              onClick={() => onSelectAddress?.(null)}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="co-province" className={CO_LABEL}>Provincia</label>
          <SearchableSelect
            id="co-province"
            value={customer.province}
            options={PROVINCE_NAMES}
            placeholder="Elige tu provincia"
            inputClassName={CO_FIELD}
            onChange={(v) => {
              onChange('province', v);
              if (v !== customer.province) onChange('city', '');
            }}
          />
        </div>
        <div>
          <label htmlFor="co-city" className={CO_LABEL}>Ciudad</label>
          <SearchableSelect
            id="co-city"
            value={customer.city}
            options={customer.province ? cantonsOf(customer.province) : ALL_CANTONS}
            placeholder="Elige tu ciudad"
            inputClassName={CO_FIELD}
            onChange={(v) => onChange('city', v)}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-address" className={CO_LABEL}>Dirección</label>
          <input
            id="co-address"
            type="text"
            autoComplete="street-address"
            placeholder="Calle, número, urbanización"
            value={customer.address}
            onChange={(e) => onChange('address', e.target.value)}
            className={CO_FIELD}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="co-reference" className={CO_LABEL}>Referencia (opcional)</label>
          <input
            id="co-reference"
            type="text"
            placeholder="Casa esquinera, portón negro"
            value={customer.reference}
            onChange={(e) => onChange('reference', e.target.value)}
            className={CO_FIELD}
          />
        </div>
      </div>

      <p className="mt-3 font-body text-sm text-text-muted" aria-live="polite">
        {shippingNote ?? 'El costo de envío se calcula al elegir tu ciudad.'}
      </p>
    </div>
  );
}
