import { useEffect, useRef, useState } from 'react';
import axiosInstance from '@/app/config/axiosConfig';
import { API_ENDPOINTS } from '@/app/api/endpoints';
import { IconClose } from './NavIcons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Pestaña lateral "10 % off" (fija a la izquierda, nunca se abre sola) y
 * pop-up de suscripción 50/50. Hace POST al newsletter real y muestra el
 * mensaje que devuelve la API (que ya envía el cupón de bienvenida).
 */
export default function NewsletterPopup() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError('Ingresa un correo válido.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { data } = await axiosInstance.post(API_ENDPOINTS.NEWSLETTER_SUBSCRIBE, { email: value });
      const msg = data?.message ?? data?.data?.message;
      setDone(typeof msg === 'string' && msg ? msg : 'Listo. Revisa tu correo.');
      setEmail('');
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(typeof msg === 'string' && msg ? msg : 'No pudimos suscribirte. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setDone(null); setError(null); setOpen(true); }}
        className="fixed left-0 top-[46%] z-30 rotate-180 border border-accent bg-white px-[9px] py-3.5 font-body text-[11px] font-medium uppercase tracking-[0.16em] text-accent [writing-mode:vertical-rl] hover:bg-soft"
      >
        10 % off
      </button>

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Suscripción"
        aria-hidden={!open}
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[75] grid place-items-center bg-[rgba(20,14,12,.45)] p-5 transition-opacity duration-[240ms] ease-livi ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        {...(open ? {} : ({ inert: '' } as object))}
      >
        <div
          className="relative grid w-full max-w-[780px] bg-white md:grid-cols-2"
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src="/brand/hero-m.webp"
            alt=""
            loading="lazy"
            className="hidden h-full min-h-[420px] w-full object-cover md:block"
          />
          <div className="flex flex-col justify-center px-[34px] py-10 text-center">
            <h2 className="mb-3 font-heading text-[34px]">10 % en tu primera compra</h2>
            <p className="text-text-muted">
              Únete a la lista y entérate primero de lanzamientos, reposiciones y el taller por dentro.
            </p>
            {done ? (
              <p role="status" className="mt-4 text-base text-ok">{done}</p>
            ) : (
              <form onSubmit={submit} noValidate>
                <label htmlFor="livi-pop-email" className="sr-only">Correo</label>
                <input
                  id="livi-pop-email"
                  ref={inputRef}
                  type="email"
                  required
                  value={email}
                  disabled={loading}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Correo"
                  className="mb-2.5 mt-[18px] min-h-12 w-full border border-ink px-3.5 text-[15px] focus:outline-none"
                />
                {error && <p role="alert" className="mb-2 text-sm text-error">{error}</p>}
                <button type="submit" disabled={loading} className="btn-livi btn-livi--full">
                  {loading ? 'Enviando…' : 'Continuar'}
                </button>
              </form>
            )}
            <p className="mt-3 text-xs text-text-muted">
              El descuento no aplica sobre productos ya rebajados.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar"
            className="absolute right-2.5 top-2.5 inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border border-ink bg-white [&_svg]:h-4 [&_svg]:w-4"
          >
            <IconClose />
          </button>
        </div>
      </div>
    </>
  );
}
