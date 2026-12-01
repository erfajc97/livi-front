export type CatalogNavKey = 'todo' | 'panaleras' | 'mochilas' | 'regalos';

const ITEMS: { key: CatalogNavKey; label: string; href: string }[] = [
  { key: 'todo', label: 'Todo', href: '/catalogo' },
  { key: 'panaleras', label: 'Pañaleras', href: '/catalogo/panaleras' },
  { key: 'mochilas', label: 'Mochilas', href: '/catalogo/mochilas' },
  { key: 'regalos', label: 'Regalos', href: '/regalos' },
];

/**
 * Subnav de la tienda (Todo / Pañaleras / Mochilas / Regalos). Estático: sirve
 * tanto dentro de un island como renderizado desde Astro sin hidratar.
 */
export default function CatalogSubnav({ active }: { active: CatalogNavKey }) {
  return (
    <nav
      aria-label="Categorías"
      className="flex flex-wrap justify-center gap-7 border-b border-line px-[clamp(18px,3.6vw,40px)] py-[18px] font-body text-[12.5px] font-medium uppercase leading-[1.2] tracking-[0.17em] max-[700px]:flex-nowrap max-[700px]:justify-start max-[700px]:gap-[22px] max-[700px]:overflow-x-auto max-[700px]:whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {ITEMS.map((item) => (
        <a
          key={item.key}
          href={item.href}
          aria-current={item.key === active ? 'page' : undefined}
          className={`lnk ${item.key === active ? 'on' : ''}`}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
