import { useCallback, useEffect, useState } from 'react';
import AuthModalIsland from '@/app/features/auth/AuthModalIsland';
import CartDrawer from '@/app/features/cart/components/CartDrawer';
import { useCartStore } from '@/app/store/cart/cartStore';
import AppProviders from '@/app/providers/AppProviders';
import { useShopCategories } from '@/app/features/catalog/hooks/useShopProducts';
import { navCategories } from '@/app/features/catalog/lib/categories';
import { useNavbarHook, isLinkActive } from '../../hooks/useNavbarHook';
import AnnouncementBar from './AnnouncementBar';
import MobileMenu from './MobileMenu';
import NavbarSearch from './NavbarSearch';
import NewsletterPopup from './NewsletterPopup';
import { ICON_BTN, IconBag, IconMenu, IconSearch, IconUser } from './NavIcons';

const NAV_TAIL = [
  { href: '/catalogo', label: 'Tienda', key: 'tienda', exact: true },
  { href: '/regalos', label: 'Regalos', key: 'regalos', exact: false },
  { href: '/nuestra-historia', label: 'Nuestra historia', key: 'historia', exact: false },
];

/**
 * Cabecera LIVI (prototipo): barra de anuncio burgundy + cabecera greige
 * sticky de 84 px (62 px en móvil). Escritorio: logo | menú centrado |
 * buscar · cuenta · carrito. Móvil (<960 px): menú + buscar | logo | carrito.
 */
function NavbarInner() {
  const { data: cats } = useShopCategories();
  const NAV = [
    ...navCategories(cats ?? []).map((c) => ({ ...c, exact: false })),
    ...NAV_TAIL,
  ];
  const { itemCount, isAuthenticated, authOpen, setAuthOpen, pathname } = useNavbarHook();
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  // /carrito redirige a la página anterior con ?carrito=1: aquí se abre el
  // panel lateral y se limpia el parámetro.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('carrito') === '1') {
      setDrawerOpen(true);
      url.searchParams.delete('carrito');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }, [setDrawerOpen]);

  const accountClick = () => {
    if (isAuthenticated) window.location.href = '/cuenta';
    else setAuthOpen(true);
  };

  const cartLabel = itemCount > 0 ? `Abrir carrito, ${itemCount} artículos` : 'Abrir carrito';

  const searchBtn = (extra = '') => (
    <button type="button" className={`${ICON_BTN} ${extra}`} aria-label="Buscar" onClick={() => setSearchOpen(true)}>
      <IconSearch />
    </button>
  );

  return (
    <>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 bg-grei text-ink">
        <div className="mx-auto grid h-[62px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-[clamp(18px,3.6vw,40px)] min-[960px]:flex min-[960px]:h-[84px] min-[960px]:gap-7">
          {/* Móvil: menú + buscar */}
          <div className="flex items-center min-[960px]:hidden">
            <button type="button" className={ICON_BTN} aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
              <IconMenu />
            </button>
            {searchBtn()}
          </div>

          <a
            href="/"
            aria-label="LIVI, inicio"
            className="livi-logo h-[26px] min-[960px]:h-8"
          />

          {/* Escritorio: menú centrado */}
          <nav
            aria-label="Principal"
            className="hidden flex-1 flex-nowrap justify-center gap-[clamp(14px,1.8vw,30px)] whitespace-nowrap min-[960px]:flex"
          >
            {NAV.map((l) => {
              const on = isLinkActive(l.href, pathname.split('?')[0], l.exact);
              return (
                <a
                  key={l.key}
                  href={l.href}
                  aria-current={on ? 'page' : undefined}
                  className={`lnk text-[12px] font-medium uppercase leading-[1.2] tracking-[0.15em] ${
                    on ? 'on text-accent' : ''
                  } ${l.key === 'tienda' ? 'max-[1080px]:hidden' : ''}`}
                >
                  {l.label}
                </a>
              );
            })}
          </nav>

          {/* Iconos */}
          <div className="flex items-center justify-end gap-1.5">
            {searchBtn('max-[959px]:hidden')}
            <button
              type="button"
              className={`${ICON_BTN} max-[959px]:hidden`}
              aria-label="Cuenta"
              onClick={accountClick}
            >
              <IconUser />
            </button>
            <button
              type="button"
              className={ICON_BTN}
              aria-label={cartLabel}
              onClick={() => setDrawerOpen(true)}
            >
              <IconBag />
              {itemCount > 0 && (
                <span className="absolute right-0.5 top-1 h-4 min-w-4 rounded-lg bg-accent px-1 text-center font-body text-[10px] font-medium leading-4 text-white">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        links={NAV}
        open={menuOpen}
        pathname={pathname}
        isAuthenticated={isAuthenticated}
        onAuthOpen={() => setAuthOpen(true)}
        onClose={closeMenu}
      />
      <NavbarSearch open={searchOpen} onClose={closeSearch} />
      <NewsletterPopup />
      <AuthModalIsland open={authOpen} onClose={() => setAuthOpen(false)} />
      <CartDrawer />
    </>
  );
}

export default function Navbar() {
  return (
    <AppProviders withToaster>
      <NavbarInner />
    </AppProviders>
  );
}
