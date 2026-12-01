import AppProviders from '@/app/providers/AppProviders';
import { Component } from 'react';
import { useProfileHook } from './hooks/useProfileHook';
import AccountTabs from './components/AccountTabs';
import { PROFILE_TABS } from './data';
import OrdersTab from './components/OrdersTab';
import ProfileTab from './components/ProfileTab';
import AddressesTab from './components/AddressesTab';

const TAB_CONTENT = {
  perfil: ProfileTab,
  direcciones: AddressesTab,
  pedidos: OrdersTab,
} as const;

/** Si una pestaña falla al renderizar, la página no muere: se muestra un
    aviso y el sidebar sigue navegable. */
class TabErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) { console.error('[mi-cuenta] error en pestaña:', err); }
  render() {
    if (this.state.failed) {
      return (
        <div className="border border-border bg-surface p-6">
          <p className="font-body text-sm text-text">No se pudo cargar esta sección.</p>
          <button
            type="button"
            onClick={() => this.setState({ failed: false })}
            className="mt-3 border-b border-text pb-0.5 font-body text-xs text-text transition-colors hover:border-accent hover:text-accent"
          >
            Reintentar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Pedidos, datos y direcciones de quien ya inició sesión (/cuenta). */
export function ProfileContent() {
  const { activeTab, setActiveTab, user } = useProfileHook();
  const ActiveComponent = TAB_CONTENT[activeTab];

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-28 pt-14 md:px-10">
      <h1 className="text-[40px]">Tu cuenta</h1>
      <p className="mt-3 font-body text-text-muted">
        {user?.name ? `Hola, ${user.name}. ` : ''}Tus pedidos y tus datos de entrega.
      </p>

      <AccountTabs tabs={PROFILE_TABS} active={activeTab} onChange={setActiveTab} prefix="perfil" label="Tu cuenta" />

      <div role="tabpanel" id={`panel-perfil-${activeTab}`} aria-labelledby={`tab-perfil-${activeTab}`}>
        <TabErrorBoundary key={activeTab}>
          <ActiveComponent />
        </TabErrorBoundary>
      </div>
    </div>
  );
}

export default function Profile() {
  return (
    <AppProviders>
      <ProfileContent />
    </AppProviders>
  );
}
