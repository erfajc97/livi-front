import { useEffect, useRef, useState } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import axiosInstance from '@/app/config/axiosConfig';
import { API_ENDPOINTS } from '@/app/api/endpoints';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import { sonnerResponse } from '@/app/helpers/sonnerResponse';
import { prepareReceiptUpload } from '@/app/helpers/prepareImageUpload';
import { useAuthStore } from '@/app/store/auth/authStore';
import {
  DEFAULT_DISPATCH_CUTOFF_HOUR,
  deliveryRangeShort,
  dispatchDateShort,
} from '@/app/helpers/deliveryWindow';
import { useDeliveryOffsetQuery, useDispatchCutoffQuery } from '@/app/tanstack-queries/settingsQuery';
import { BANK_ACCOUNTS, TRANSFER_CONTACT } from '@/app/features/checkout/data';
import { loadLastOrder } from '../lastOrder';
import GoogleReviewOptIn from './GoogleReviewOptIn';

/** Lo que la confirmación necesita; todo opcional porque depende de la fuente. */
interface ConfirmationData {
  id?: number | string;
  orderNumber?: string;
  name?: string;
  email?: string;
  total?: number;
  /** 'TRANSFERENCIA' | 'PAYPHONE' */
  method?: string;
  isGift?: boolean;
  giftMessage?: string;
  deliveryMode?: string;
}

type View =
  | { kind: 'loading' }
  | { kind: 'failed'; error: string }
  | { kind: 'ok'; data: ConfirmationData };

interface Props {
  /** Id de la orden en /checkout/confirmacion/{orden}. */
  orden?: string;
  /** Página de gracias sin parámetros (/confirmacion): no es un error no tener datos. */
  generic?: boolean;
}

/** Une la instantánea local con lo que devolvió el servidor (el servidor manda). */
function merge(snap: ConfirmationData | null, server: ConfirmationData): ConfirmationData {
  const clean = Object.fromEntries(Object.entries(server).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  return { ...(snap ?? {}), ...clean };
}

function ConfirmationContent({ orden, generic }: Props) {
  const [view, setView] = useState<View>({ kind: 'loading' });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // PayPhone may send 'id' or 'paymentId'
    const paymentId = params.get('id') || params.get('paymentId');
    const clientTransactionId = params.get('clientTransactionId');
    const target = orden || params.get('orderId') || undefined;
    const methodParam = params.get('method') || undefined;

    const fromSnapshot = (o?: string): ConfirmationData | null => {
      const snap = loadLastOrder(o);
      if (!snap) return null;
      return {
        id: snap.id, orderNumber: snap.orderNumber, name: snap.name, email: snap.email, total: snap.total,
        method: snap.paymentMethod, isGift: snap.isGift, giftMessage: snap.giftMessage, deliveryMode: snap.deliveryMode,
      };
    };

    // 1 · Retorno de Payphone: se verifica el pago contra el servidor.
    if (paymentId && clientTransactionId) {
      axiosInstance
        .get(API_ENDPOINTS.VERIFY_PAYMENT, { params: { id: paymentId, clientTransactionId } })
        .then(({ data }) => {
          const result = data?.data ?? data;
          if (result.paymentStatus === 'paid' || result.approved) {
            const o = result.order ?? {};
            setView({
              kind: 'ok',
              data: merge(fromSnapshot(o.id ? String(o.id) : undefined), {
                id: o.id, orderNumber: o.orderNumber, total: o.total != null ? Number(o.total) : undefined,
                email: o.customerEmail, name: o.customerName?.split(' ')[0], method: 'PAYPHONE',
                isGift: o.isGift, giftMessage: o.giftMessage,
              }),
            });
          } else {
            setView({ kind: 'failed', error: result.transactionStatusName || 'Pago no aprobado' });
          }
        })
        .catch((err: any) => {
          setView({ kind: 'failed', error: err.response?.data?.message || 'Error al verificar el pago' });
        });
      return;
    }

    // 2 · Orden concreta (transferencia): instantánea local o, con sesión, el servidor.
    if (target) {
      const snap = fromSnapshot(target);
      const method = methodParam ?? snap?.method ?? 'TRANSFERENCIA';
      if (snap) {
        setView({ kind: 'ok', data: { ...snap, method } });
        return;
      }
      if (useAuthStore.getState().isAuthenticated) {
        axiosInstance
          .get(`${API_ENDPOINTS.ORDER}/${target}`)
          .then(({ data }) => {
            const o = data?.data ?? data?.content ?? data;
            setView({
              kind: 'ok',
              data: {
                id: o.id ?? target, orderNumber: o.orderNumber, total: o.total != null ? Number(o.total) : undefined,
                email: o.customerEmail, name: o.customerName?.split(' ')[0], method: o.paymentMethod ?? method,
                isGift: o.isGift, giftMessage: o.giftMessage,
              },
            });
          })
          .catch(() => setView({ kind: 'ok', data: { id: target, method } }));
        return;
      }
      setView({ kind: 'ok', data: { id: target, method } });
      return;
    }

    // 3 · Sin parámetros: solo la página de gracias genérica lo permite.
    if (generic) {
      setView({ kind: 'ok', data: fromSnapshot() ?? {} });
      return;
    }
    setView({
      kind: 'failed',
      error: `No se encontraron datos de pago. Parámetros recibidos: ${window.location.search || '(ninguno)'}`,
    });
  }, [orden, generic]);

  if (view.kind === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24" role="status">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-accent" />
        <p className="font-body text-sm text-text-muted">Verificando tu pedido…</p>
      </div>
    );
  }

  if (view.kind === 'failed') {
    return (
      <div className="mx-auto max-w-[760px] py-20 text-center">
        <h1 className="text-[clamp(30px,3vw,40px)]">Pago no completado</h1>
        <p className="mx-auto mt-4 max-w-md font-body text-text-muted">{view.error}</p>
        <p className="mt-6">
          <a href="/checkout" className="btn-livi">Intentar de nuevo</a>
        </p>
        <p className="mt-6">
          <a href="/catalogo" className="lnk font-body text-sm">Seguir comprando</a>
        </p>
      </div>
    );
  }

  return <Confirmation data={view.data} />;
}

function Confirmation({ data }: { data: ConfirmationData }) {
  const { data: offset = 0 } = useDeliveryOffsetQuery();
  const { data: cutoff = DEFAULT_DISPATCH_CUTOFF_HOUR } = useDispatchCutoffQuery();

  const isTransfer = data.method === 'TRANSFERENCIA';
  const isCard = data.method === 'PAYPHONE';
  const isPickup = data.deliveryMode === 'pickup';

  const steps = [
    { label: 'Recibido', note: 'Hoy', on: true },
    { label: 'Confirmado', note: isTransfer ? 'Al validar tu pago' : 'Hoy', on: !isTransfer },
    { label: isPickup ? 'Listo para retiro' : 'Enviado', note: dispatchDateShort(cutoff), on: false },
    { label: 'Entregado', note: isPickup ? 'Al retirarlo' : deliveryRangeShort(offset, cutoff), on: false },
  ];

  return (
    <div className="mx-auto max-w-[760px] pb-28 pt-16 text-center md:pt-20">
      {/* Caballito: balanceo de 7° una sola vez (keyframes `rock` del prototipo). */}
      <style>{`
        @keyframes livi-rock{0%{transform:rotate(0)}15%{transform:rotate(-7deg)}35%{transform:rotate(5deg)}55%{transform:rotate(-3deg)}75%{transform:rotate(1.4deg)}100%{transform:rotate(0)}}
        .livi-rock{transform-origin:50% 92%;animation:livi-rock 1.8s var(--ease-livi) 1 both}
        @media (prefers-reduced-motion:reduce){.livi-rock{animation:none}}
      `}</style>
      <GoogleReviewOptIn orderId={data.id ?? data.orderNumber} email={data.email} />

      <span className="livi-horse livi-rock text-accent" style={{ width: 80 }} role="img" aria-label="LIVI" />

      <p className="mt-6 font-body text-text-muted" aria-live="polite">
        {data.orderNumber ? `Pedido ${data.orderNumber}` : data.id ? `Pedido n.º ${data.id}` : 'Pedido recibido'}
      </p>
      <h1 className="mb-4 mt-2.5 text-[clamp(30px,3.4vw,44px)]">
        {data.name ? `Gracias, ${data.name}. Ya lo tenemos.` : 'Gracias. Ya lo tenemos.'}
      </h1>
      <p className="mx-auto max-w-xl font-body text-text-muted">
        {data.email ? `Te enviamos el detalle a ${data.email}. ` : 'Te enviamos el detalle a tu correo. '}
        {isTransfer &&
          `Para confirmarlo, transfiere ${data.total != null ? formatCurrency(data.total) : 'el total'} y envía el comprobante por WhatsApp o desde el correo.`}
        {isCard && 'Tu pago con tarjeta quedó aprobado.'}
      </p>

      {isTransfer && <TransferBox data={data} />}

      <ol className="my-10 grid grid-cols-2 gap-y-6 text-left sm:grid-cols-4" aria-label="Estado de tu pedido">
        {steps.map((s) => (
          <li
            key={s.label}
            className={`border-t-2 pr-3 pt-3.5 font-body text-sm ${s.on ? 'border-accent' : 'border-line'}`}
            aria-current={s.on && s.label === 'Recibido' ? 'step' : undefined}
          >
            <b className="block font-medium">{s.label}</b>
            <span className="text-text-muted">{s.note}</span>
          </li>
        ))}
      </ol>

      {data.isGift && (
        <p className="font-body">
          Va como regalo{data.giftMessage ? `, con tu mensaje: “${data.giftMessage}”` : ''}.
        </p>
      )}

      <p className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-body">
        <a href="/" className="lnk">Volver al inicio</a>
        <a href="/catalogo" className="lnk">Seguir comprando</a>
      </p>
    </div>
  );
}

/** Cuentas bancarias + subida opcional del comprobante. */
function TransferBox({ data }: { data: ConfirmationData }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const upload = async (file: File) => {
    if (!data.id) return;
    setUploading(true);
    try {
      const fd = new FormData();
      // Una foto de teléfono pasa fácil los 5 MB que acepta el endpoint.
      fd.append('receipt', await prepareReceiptUpload(file));
      // Sin sesión, el correo del pedido es lo que prueba que la orden es suya.
      if (data.email) fd.append('email', data.email);
      await axiosInstance.post(`/payments/${data.id}/upload-receipt`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploaded(true);
      sonnerResponse('Comprobante recibido. Lo validaremos pronto.', 'success');
    } catch {
      sonnerResponse('No pudimos subir el comprobante. Envíalo por WhatsApp o al correo.', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-[440px] text-left">
      <p className="mb-2 font-body text-sm text-text-muted">Transfiere a cualquiera de estas cuentas:</p>
      <div className="flex flex-col gap-3">
        {BANK_ACCOUNTS.map((bank) => (
          <div key={bank.id} className="bg-soft p-3.5 font-mono text-[13px] uppercase leading-[1.8]">
            <b className="font-medium">{bank.name}</b>
            {bank.rows.map(([label, value]) => (
              <div key={label}>{label} · {value}</div>
            ))}
          </div>
        ))}
        {data.total != null && (
          <div className="bg-soft p-3.5 font-mono text-[13px] uppercase leading-[1.8]">
            Monto · <b className="font-medium">{formatCurrency(data.total)}</b>
            {data.orderNumber && <div>Referencia · {data.orderNumber}</div>}
          </div>
        )}
      </div>

      <p className="mt-4 font-body text-sm text-text-muted">
        Comprobante por{' '}
        <a href={TRANSFER_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer" className="lnk text-ink">
          WhatsApp {TRANSFER_CONTACT.whatsappLabel}
        </a>{' '}
        o a <a href={`mailto:${TRANSFER_CONTACT.email}`} className="lnk text-ink">{TRANSFER_CONTACT.email}</a>.
      </p>

      {data.id && (
        <div className="mt-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            className="sr-only"
            id="receipt-file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
          />
          {uploaded ? (
            <p className="font-body text-sm text-ok" role="status">Comprobante recibido. Lo validaremos pronto.</p>
          ) : (
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="border border-accent bg-transparent px-4 py-2.5 font-body text-[13px] uppercase tracking-[0.1em] text-accent transition-colors hover:bg-soft disabled:opacity-50"
            >
              {uploading ? 'Subiendo…' : 'Subir comprobante aquí'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrderConfirmationIsland(props: Props) {
  return (
    <AppProviders withToaster>
      <ConfirmationContent {...props} />
    </AppProviders>
  );
}
