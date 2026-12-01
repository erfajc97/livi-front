import { useId } from 'react';
import { useShipmentTrackerHook } from '@/app/features/order/hooks/useShipmentTrackerHook';

/**
 * Rastreo del área Ayuda: input + botón (prototipo .trk).
 * Reutiliza la lógica real existente (abre el rastreo de Servientrega con la guía).
 */
export default function TrackForm() {
  const id = useId();
  const { trackingNumber, setTrackingNumber, handleSubmit } = useShipmentTrackerHook();

  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <label htmlFor={id} className="sr-only">
        Número de guía
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        required
        value={trackingNumber}
        onChange={(e) => setTrackingNumber(e.target.value)}
        placeholder="Número de guía"
        className="min-h-[46px] min-w-0 flex-1 border border-line bg-white px-3 font-body text-[15px] text-text outline-none focus-visible:border-accent"
      />
      <button type="submit" className="btn-livi" style={{ minHeight: 46, padding: '0 18px' }}>
        Rastrear
      </button>
    </form>
  );
}
