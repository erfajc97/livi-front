import { useEffect, useState } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import AuthModalIsland from '@/app/features/auth/AuthModalIsland';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import { useCheckoutHook } from '../hooks/useCheckoutHook';
import CheckoutForm from './CheckoutForm';
import CheckoutOrderSummary from './CheckoutOrderSummary';

function CheckoutContent() {
  const data = useCheckoutHook();
  const [summaryOpen, setSummaryOpen] = useState(false);

  // El carrito vive en localStorage: hasta montar, el HTML del servidor (vacío)
  // y el del cliente no coinciden. Se espera al montaje para evitar el parpadeo.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="min-h-[60vh]" aria-busy="true" />;

  const qty = data.items.reduce((n, i) => n + i.quantity, 0);

  // Con la orden en curso el carrito ya se vació: no mostrar "vacío" mientras redirige.
  if (data.items.length === 0 && !data.isPending) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-[38px]">Tu carrito está vacío</h1>
        <p className="mt-5">
          <a href="/catalogo" className="btn-livi">Ir a la tienda</a>
        </p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-x-[clamp(24px,4vw,60px)] gap-y-6 pb-24 pt-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:pt-10">
      <CheckoutForm data={data} />

      {/* Resumen: columna derecha en escritorio; en móvil, barra plegable arriba. */}
      <aside className="order-first lg:sticky lg:top-6 lg:order-none lg:bg-soft lg:p-[26px]" aria-label="Resumen del pedido">
        <button
          type="button"
          aria-expanded={summaryOpen}
          aria-controls="co-summary-body"
          onClick={() => setSummaryOpen((o) => !o)}
          className="flex min-h-14 w-full items-center justify-between gap-3 bg-soft px-[18px] text-left font-body text-[15px] text-accent lg:hidden"
        >
          <span>{summaryOpen ? 'Ocultar' : 'Ver'} resumen del pedido ({qty})</span>
          <b className="font-medium text-ink">{formatCurrency(data.total)}</b>
        </button>
        <div
          id="co-summary-body"
          className={`bg-soft px-[18px] pb-5 pt-1.5 lg:block lg:bg-transparent lg:p-0 ${summaryOpen ? 'block' : 'hidden'}`}
        >
          <CheckoutOrderSummary data={data} />
        </div>
      </aside>

      {/* Registro/inicio de sesión sin salir del checkout (compra guest) */}
      <AuthModalIsland open={data.authOpen} onClose={data.closeAuth} />
    </div>
  );
}

export default function Checkout() {
  return (
    <AppProviders withToaster>
      <CheckoutContent />
    </AppProviders>
  );
}
