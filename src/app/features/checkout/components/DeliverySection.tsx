import { formatCurrency } from '@/app/helpers/formatCurrency';
import { OptionButton } from './CheckoutStep';
import type { DeliveryMethod, DeliveryOption } from '../types';

/** Métodos que el cliente retira en persona (no se envían). */
export const PICKUP_METHODS: DeliveryMethod[] = ['ENTREGA_PERSONAL', 'RETIRO_PIWU'];

export const isPickupMethod = (method: DeliveryMethod | null) =>
  method != null && PICKUP_METHODS.includes(method);

/**
 * Puntos de retiro con su ubicación real en Google Maps: quien retira necesita
 * saber a dónde ir, y un nombre suelto no alcanza.
 */
export const PICKUP_PLACES: Record<string, { name: string; hint: string; mapsUrl: string }> = {
  RETIRO_PIWU: {
    name: 'Piwu Market',
    hint: 'Retiro en el local · Urdesa',
    mapsUrl: 'https://maps.app.goo.gl/D2wHX9e1yFdRVpmAA',
  },
  ENTREGA_PERSONAL: {
    name: 'Plaza Tía — La Joya',
    hint: 'Entrega personal en el punto acordado',
    mapsUrl: 'https://maps.app.goo.gl/gHDxiQzobtaQyameA',
  },
};

export type DeliveryMode = 'shipping' | 'pickup';

interface DeliverySectionProps {
  options: DeliveryOption[];
  selected: DeliveryMethod | null;
  onSelect: (method: DeliveryMethod) => void;
  mode: DeliveryMode;
  onModeChange: (mode: DeliveryMode) => void;
}

/**
 * Paso 1 (parte superior): envío a domicilio o retiro. En retiro se listan los
 * puntos con su costo y mapa; en envío el método lo decide la ciudad (lo elige
 * el hook solo), así que aquí no se pregunta.
 */
export default function DeliverySection({
  options,
  selected,
  onSelect,
  mode,
  onModeChange,
}: DeliverySectionProps) {
  const pickupOptions = options.filter((opt) => PICKUP_METHODS.includes(opt.method));

  return (
    <div>
      <div className="my-4 grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Cómo la recibes">
        <OptionButton
          pressed={mode === 'shipping'}
          title="Envíenmelo"
          hint="Servientrega a todo el país"
          onClick={() => onModeChange('shipping')}
        />
        <OptionButton
          pressed={mode === 'pickup'}
          title="Lo retiro yo"
          hint="Guayaquil · Plaza Tía o Piwu Market"
          onClick={() => onModeChange('pickup')}
        />
      </div>

      {mode === 'pickup' && (
        <div className="flex flex-col gap-3" role="group" aria-label="Punto de retiro">
          {pickupOptions.length === 0 ? (
            <p className="font-body text-sm text-text-muted">No hay puntos de retiro disponibles.</p>
          ) : (
            pickupOptions.map((opt) => {
              const place = PICKUP_PLACES[opt.method];
              return (
                <div key={opt.id}>
                  <OptionButton
                    pressed={selected === opt.method}
                    title={place?.name ?? opt.label}
                    hint={place?.hint}
                    aside={opt.cost === 0 ? 'Sin costo' : formatCurrency(opt.cost)}
                    onClick={() => onSelect(opt.method)}
                  />
                  {place && (
                    <a
                      href={place.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-block font-body text-[13px] text-text-muted underline underline-offset-2 transition-colors hover:text-accent"
                    >
                      Ver ubicación en Maps
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
