import { useEffect } from 'react';
import { isLinkActive } from '../../hooks/useNavbarHook';
import { IconClose } from './NavIcons';

interface MobileMenuProps {
  /** Categorías dinámicas + Tienda/Regalos/Historia (desde Navbar). */
  links?: { href: string; label: string; exact?: boolean }[];
  open: boolean;
  pathname: string;
  isAuthenticated?: boolean;
  onAuthOpen?: () => void;
  onClose: () => void;
}

/** Categorías en la fuente de títulos (prototipo: 30 px / 1.55). */
export const MAIN_LINKS = [
  { href: '/catalogo/panaleras', label: 'Pañaleras' },
  { href: '/catalogo/mochilas', label: 'Mochilas' },
  { href: '/catalogo', label: 'Tienda', exact: true },
  { href: '/regalos', label: 'Regalos' },
  { href: '/nuestra-historia', label: 'Nuestra historia' },
  { href: '/el-taller', label: 'El taller' },
];

const lnk =
  'lnk text-accent';

/**
 * Menú móvil de pantalla completa, blanco, con fundido de 240 ms.
 * Siempre montado para poder animar la opacidad; `inert` + aria-hidden lo
 * sacan del árbol de foco cuando está cerrado.
 */
export default function MobileMenu({
  links,
  open,
  pathname,
  isAuthenticated,
  onAuthOpen,
  onClose,
}: MobileMenuProps) {
  // Bloqueo de scroll y Escape mientras está abierto.
  useEffect(() => {
    if (!open) return;
    const { body } = document;
    const prev = body.style.overflow;
    body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    // Si el viewport pasa a escritorio con el menú abierto, se cierra solo.
    const onResize = () => window.innerWidth >= 960 && onClose();
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menú"
      aria-hidden={!open}
      {...(open ? {} : ({ inert: '' } as object))}
      className={`fixed inset-0 z-[62] overflow-auto bg-white transition-opacity duration-[240ms] ease-livi ${
        open ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar menú"
        className="absolute left-3 top-3 inline-flex h-10 w-10 items-center justify-center text-text [&_svg]:h-5 [&_svg]:w-5"
      >
        <IconClose />
      </button>

      <div className="px-[clamp(18px,3.6vw,40px)] pb-10 pt-[76px]">
        {(links ? [...links.filter((l) => l.href !== '/el-taller'), { href: '/el-taller', label: 'El taller' }] : MAIN_LINKS).map((l) => (
          <a
            key={l.href}
            href={l.href}
            onClick={onClose}
            aria-current={isLinkActive(l.href, pathname, !!l.exact) ? 'page' : undefined}
            className="block font-heading text-[30px] font-normal leading-[1.55] text-text no-underline [-webkit-text-stroke:.018em_currentColor] aria-[current=page]:text-accent"
          >
            {l.label}
          </a>
        ))}

        <p className="mt-7 text-[15px] text-text">
          {isAuthenticated ? (
            <a className={lnk} href="/cuenta" onClick={onClose}>Mi cuenta</a>
          ) : (
            <button
              type="button"
              className={`${lnk} cursor-pointer border-0 bg-transparent p-0 text-[15px]`}
              onClick={() => { onClose(); onAuthOpen?.(); }}
            >
              Mi cuenta
            </button>
          )}
          {' · '}
          <a className={lnk} href="/faq" onClick={onClose}>Ayuda</a>
          {' · '}
          <a className={lnk} href="/rastrear" onClick={onClose}>Rastrear pedido</a>
        </p>
      </div>
    </div>
  );
}
