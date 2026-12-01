import { useState } from 'react';
import axiosInstance from '@/app/config/axiosConfig';
import { API_ENDPOINTS } from '@/app/api/endpoints';
import { toast } from 'sonner';

/**
 * Banda de comunidad (burgundy) con el formulario de suscripción. Reutiliza el
 * endpoint de newsletter de siempre.
 */
export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error('Por favor ingresa un correo electrónico válido.');
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post(API_ENDPOINTS.NEWSLETTER_SUBSCRIBE, { email });
      setSubmitted(true);
      toast.success('¡Te has suscrito exitosamente!');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al suscribirse. Intenta de nuevo.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-accent px-[clamp(18px,3.6vw,40px)] py-[clamp(48px,6vw,80px)] text-center text-[#F3EEE6]" aria-labelledby="comunidad-livi">
      <h2 id="comunidad-livi" className="mb-3 text-[clamp(28px,2.6vw,38px)]">Únete a la comunidad LIVI</h2>
      <p className="mx-auto mb-[26px] max-w-[460px] opacity-85">
        Lanzamientos, reposiciones y momentos del taller, antes que nadie.
      </p>

      {submitted ? (
        <p className="font-heading text-lg">¡Gracias! Te avisaremos con las novedades.</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto flex max-w-[320px] border-b border-[#F3EEE6]/60" noValidate>
          <label htmlFor="comunidad-email" className="sr-only">Correo electrónico</label>
          <input
            id="comunidad-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo"
            required
            disabled={loading}
            autoComplete="email"
            className="flex-1 border-0 bg-transparent py-2.5 font-body text-[15px] text-[#F3EEE6] outline-none placeholder:text-[#F3EEE6]/60 focus-visible:outline-none"
          />
          <button type="submit" disabled={loading} aria-label="Suscribirme" className="px-1 text-[18px] text-[#F3EEE6] disabled:opacity-50">
            →
          </button>
        </form>
      )}
    </section>
  );
}
