import { useEffect, useState } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import { useAuthStore } from '@/app/store/auth/authStore';
import LoginForm from '@/app/features/auth/components/LoginForm';
import RegisterForm from '@/app/features/auth/components/RegisterForm';
import ForgotPasswordForm from '@/app/features/auth/components/ForgotPasswordForm';
import AccountTabs from './components/AccountTabs';
import { ProfileContent } from './Profile';

type GuestTab = 'in' | 'up';

const GUEST_TABS: { id: GuestTab; label: string }[] = [
  { id: 'in', label: 'Ingresar' },
  { id: 'up', label: 'Crear cuenta' },
];

/**
 * /cuenta (prototipo `.acct`): sin sesión, pestañas Ingresar / Crear cuenta con
 * la auth de siempre (correo + Google); con sesión, pedidos, datos y direcciones.
 * Para comprar no hace falta cuenta.
 */
function AccountContent() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [tab, setTab] = useState<GuestTab>('in');
  const [forgot, setForgot] = useState(false);

  // La sesión vive en el navegador: hasta montar, el HTML del servidor
  // (sin sesión) y el del cliente no coinciden.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="min-h-[60vh]" aria-busy="true" />;
  if (isAuthenticated) return <ProfileContent />;

  const changeTab = (next: GuestTab) => {
    setForgot(false);
    setTab(next);
  };

  return (
    <div className="mx-auto w-full max-w-[520px] px-5 pb-28 pt-14">
      <h1 className="text-[40px]">Tu cuenta</h1>
      <p className="mt-3 font-body text-text-muted">
        Para ver tus pedidos y guardar tu dirección. Para comprar no la necesitas.
      </p>

      <AccountTabs tabs={GUEST_TABS} active={tab} onChange={changeTab} prefix="cuenta" label="Ingresar o crear cuenta" />

      <div role="tabpanel" id={`panel-cuenta-${tab}`} aria-labelledby={`tab-cuenta-${tab}`}>
        {forgot ? (
          <ForgotPasswordForm onSwitchToLogin={() => setForgot(false)} />
        ) : tab === 'in' ? (
          <LoginForm bare onSuccess={() => {}} onSwitchToRegister={() => changeTab('up')} onSwitchToForgot={() => setForgot(true)} />
        ) : (
          <RegisterForm bare onSuccess={() => {}} onSwitchToLogin={() => changeTab('in')} />
        )}
      </div>
    </div>
  );
}

export default function Account() {
  return (
    <AppProviders>
      <AccountContent />
    </AppProviders>
  );
}
