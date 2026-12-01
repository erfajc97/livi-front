import { useState } from 'react';
import Loader from '@/app/components/Loader';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import type { useCheckoutHook } from '../hooks/useCheckoutHook';
import CheckoutStep from './CheckoutStep';
import DeliverySection, { PICKUP_PLACES } from './DeliverySection';
import AddressSection from './AddressSection';
import ContactSection from './ContactSection';
import PaymentSection from './PaymentSection';
import { CO_MISS } from './fieldClasses';

type CheckoutData = ReturnType<typeof useCheckoutHook>;

interface CheckoutFormProps {
  data: CheckoutData;
}

/**
 * Columna izquierda del checkout (prototipo): tres pasos que se cierran con su
 * resumen y "Cambiar", y debajo "Confirmar pedido · $total" que sigue
 * deshabilitado mientras falte algo, diciendo exactamente qué.
 */
export default function CheckoutForm({ data }: CheckoutFormProps) {
  const {
    step, setStep, customer, deliveryMethod, deliveryOptions, deliveryMode, setDeliveryMode, setDeliveryMethod,
    handleCustomerChange, savedAddresses, selectedAddressId, handleSelectAddress, isAuthenticated, openAuth,
    paymentMethod, setPaymentMethod, termsAccepted, setTermsAccepted, payphoneSurcharge, total, isPending,
    isPickup, deliveryReady, dataReady, dataError, missing, goNext, handleConfirm, deliveryCost, shippingPending,
    couponFreeShipping, freeShippingApplies,
  } = data;

  // El error de los datos solo aparece cuando el cliente ya escribió algo.
  const [dataTouched, setDataTouched] = useState(false);
  const touchedChange = (field: Parameters<typeof handleCustomerChange>[0], value: string) => {
    setDataTouched(true);
    handleCustomerChange(field, value);
  };

  const shippingNote = shippingPending
    ? null
    : couponFreeShipping || freeShippingApplies
      ? 'Tu envío es gratis.'
      : deliveryMethod
        ? `Envío Servientrega: ${deliveryCost === 0 ? 'sin costo' : formatCurrency(deliveryCost)}.`
        : null;

  const pickupPlace = deliveryMethod ? PICKUP_PLACES[deliveryMethod] : undefined;
  const deliverySummary = isPickup
    ? `Retiro${pickupPlace ? ` en ${pickupPlace.name}` : ''}`
    : `${customer.city}${customer.address ? ` · ${customer.address}` : ''}`;
  const dataSummary = `${`${customer.name} ${customer.lastName}`.trim()} · ${customer.email}`;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter dentro de un campo avanza de paso; confirmar es siempre un clic explícito.
    if (step < 3) goNext(step as 1 | 2);
  };

  return (
    <div>
      <h1 className="text-[clamp(32px,3.2vw,42px)]">Finaliza tu compra</h1>
      <p className="mb-6 mt-2.5 font-body text-text-muted">
        Son tres pasos. ¿Dudas? WhatsApp +593 95 901 0268.
      </p>

      <form onSubmit={onSubmit} noValidate>
        <CheckoutStep n={1} title="¿Cómo la recibes?" current={step} summary={deliverySummary} onEdit={setStep}>
          <DeliverySection
            options={deliveryOptions}
            selected={deliveryMethod}
            onSelect={setDeliveryMethod}
            mode={deliveryMode}
            onModeChange={setDeliveryMode}
          />
          {!isPickup && (
            <AddressSection
              customer={customer}
              onChange={handleCustomerChange}
              savedAddresses={savedAddresses}
              selectedAddressId={selectedAddressId}
              onSelectAddress={handleSelectAddress}
              shippingNote={shippingNote}
            />
          )}
          <button type="submit" className="btn-livi mt-[18px]" disabled={!deliveryReady}>
            Continuar
          </button>
        </CheckoutStep>

        <CheckoutStep n={2} title="Tus datos" current={step} summary={dataSummary} onEdit={setStep}>
          <ContactSection
            customer={customer}
            onChange={touchedChange}
            isAuthenticated={isAuthenticated}
            onLogin={openAuth}
            error={dataTouched ? dataError : null}
          />
          <button type="submit" className="btn-livi mt-3.5" disabled={!dataReady}>
            Continuar
          </button>
        </CheckoutStep>

        <CheckoutStep n={3} title="¿Cómo pagas?" current={step} onEdit={setStep}>
          <PaymentSection
            selected={paymentMethod}
            onSelect={setPaymentMethod}
            surcharge={payphoneSurcharge}
            termsAccepted={termsAccepted}
            onTermsChange={setTermsAccepted}
          />
        </CheckoutStep>
      </form>

      <div className="border-t border-line pt-[22px]">
        <button
          type="button"
          className="btn-livi btn-livi--full"
          disabled={missing.length > 0 || isPending}
          onClick={handleConfirm}
        >
          {isPending ? <Loader size={18} color="currentColor" /> : `Confirmar pedido · ${formatCurrency(total)}`}
        </button>
        {missing.length > 0 && (
          <p className={CO_MISS} aria-live="polite">
            Para confirmar falta: {missing.join(', ')}.
          </p>
        )}
      </div>
    </div>
  );
}
