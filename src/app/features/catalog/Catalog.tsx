import { useEffect, useMemo, useState } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import ProductCard from '@/app/features/product/components/ProductCard';
import ProductCardSkeleton from '@/app/components/UI/ProductCardSkeleton';
import { expandByColor, entryKey, swatchBackground } from '@/app/features/product/components/productColors';
import type { Product } from '@/app/types/global.types';
import type { CatalogNavKey } from './components/CatalogSubnav';
import ToteVsBackpack from './components/ToteVsBackpack';
import { useShopCategories, useShopProducts } from './hooks/useShopProducts';
import {
  findCategory,
  type CategoryKind,
  type CategoryLite,
} from './lib/categories';

interface CatalogProps {
  /** Sección activa: /catalogo (todo), /catalogo/panaleras o /catalogo/mochilas. */
  kind?: CategoryKind;
  /** Productos y categorías resueltos en el servidor (primer pintado sin esqueleto). */
  initialProducts?: Product[];
  initialCategories?: CategoryLite[];
}

type SortKey = 'dest' | 'asc' | 'desc';

const TITLES: Record<CatalogNavKey, string> = {
  todo: 'Todo',
  panaleras: 'Pañaleras',
  mochilas: 'Mochilas',
  regalos: 'Regalos',
};

const WRAP = 'mx-auto w-full max-w-[1440px] px-[clamp(18px,3.6vw,40px)]';

/** Filtros heredados de la URL (`?search=`, `?marca=`): se siguen aceptando. */
function readLegacyParams() {
  if (typeof window === 'undefined') return { search: '', marca: '', categoria: '' };
  const p = new URLSearchParams(window.location.search);
  return { search: (p.get('search') ?? '').trim().toLowerCase(), marca: (p.get('marca') ?? '').trim().toLowerCase(), categoria: (p.get('categoria') ?? '').trim().toLowerCase() };
}

function CatalogContent({ kind, initialProducts, initialCategories }: CatalogProps) {
  const active: CatalogNavKey = kind ?? 'todo';

  // Todo el catálogo en una sola petición: destacados = más vendidos primero.
  // El resto (color, precio, vista) se resuelve aquí.
  const { data: products = [], isLoading: loadingProducts } = useShopProducts(initialProducts);
  const { data: categories = [], isLoading: loadingCategories } = useShopCategories(initialCategories);

  const [view, setView] = useState<4 | 3>(4);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [colorFilter, setColorFilter] = useState('all');
  const [order, setOrder] = useState<SortKey>('dest');
  const [legacy, setLegacy] = useState({ search: '', marca: '', categoria: '' });
  useEffect(() => setLegacy(readLegacyParams()), []);

  const categoryOf = (k: CategoryKind) => findCategory(categories, k);
  const section = kind ? categoryOf(kind) : undefined;

  // Productos de la sección (sin accesorios ocultos: esa categoría ya se filtra
  // al no publicarse mientras esté vacía).
  const sectionProducts = useMemo(() => {
    let list = products.filter((p) => p.isActive !== false);
    if (kind) list = section ? list.filter((p) => p.categoryId === section.id) : [];
    if (legacy.categoria) {
      const cat = categories.find((c) => c.slug.toLowerCase() === legacy.categoria);
      list = cat ? list.filter((p) => p.categoryId === cat.id) : [];
    }
    if (legacy.search) list = list.filter((p) => p.name.toLowerCase().includes(legacy.search));
    if (legacy.marca) {
      list = list.filter(
        (p) =>
          String(p.marcaId ?? '') === legacy.marca ||
          (p.marca?.slug ?? p.marca?.name ?? '').toLowerCase() === legacy.marca,
      );
    }
    return list;
  }, [products, kind, section, legacy, categories]);

  const entries = useMemo(() => expandByColor(sectionProducts), [sectionProducts]);

  // Chips de color: solo los colores que existen en esta sección.
  const colorChips = useMemo(() => {
    const seen = new Map<string, { key: string; name: string; hex: string }>();
    for (const e of entries) {
      if (e.colorKey && !seen.has(e.colorKey)) {
        seen.set(e.colorKey, { key: e.colorKey, name: e.colorName ?? e.colorKey, hex: e.colorHex ?? '#8A7B6B' });
      }
    }
    return [...seen.values()];
  }, [entries]);

  const shown = useMemo(() => {
    let list = colorFilter === 'all' ? entries : entries.filter((e) => e.colorKey === colorFilter);
    if (order === 'asc') list = [...list].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (order === 'desc') list = [...list].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return list;
  }, [entries, colorFilter, order]);

  // "¿Tote o mochila?": solo en /catalogo y solo si hay exactamente una pañalera
  // tote y una mochila (derivado de los datos reales).
  const comparison = useMemo(() => {
    if (kind) return null;
    const pan = categoryOf('panaleras');
    const moc = categoryOf('mochilas');
    if (!pan || !moc) return null;
    const live = products.filter((p) => p.isActive !== false);
    const totes = live.filter((p) => p.categoryId === pan.id && /tote/i.test(p.name));
    const backpacks = live.filter((p) => p.categoryId === moc.id);
    return totes.length === 1 && backpacks.length === 1 ? { tote: totes[0], backpack: backpacks[0] } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, products, categories]);

  const loading = loadingProducts || (Boolean(kind) && loadingCategories);

  // Mismos cortes que el prototipo: 4 cols > 1100, 3 cols hasta 700, 2 cols debajo.
  const gridCols =
    view === 3
      ? 'grid-cols-2 min-[701px]:grid-cols-3'
      : 'grid-cols-2 min-[701px]:grid-cols-3 min-[1101px]:grid-cols-4';

  const chipCls = (on: boolean) =>
    `inline-flex min-h-[38px] items-center gap-2 border px-3.5 font-body text-[14px] transition-colors ${
      on ? 'border-accent bg-accent text-white' : 'border-line bg-white text-text hover:border-accent'
    }`;

  return (
    <div className="bg-bg">
      <div className={WRAP}>
        <header className="pb-[18px] pt-10">
          <h1 className="text-[clamp(30px,3vw,40px)]">{legacy.categoria ? (categories.find((c) => c.slug.toLowerCase() === legacy.categoria)?.name ?? TITLES[active]) : TITLES[active]}</h1>
        </header>

        {/* Barra: vista cuatro/tres + filtrar y ordenar */}
        <div className="my-6 flex flex-wrap items-center justify-between gap-4 font-body text-[15px]">
          <div className="flex items-center gap-3.5 max-[700px]:invisible max-[700px]:w-0" role="group" aria-label="Vista">
            Vista
            {([4, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setView(n)}
                aria-pressed={view === n}
                className={`p-0 text-[15px] ${view === n ? 'text-accent underline underline-offset-4' : 'text-text-muted'}`}
              >
                {n === 4 ? 'Cuatro' : 'Tres'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls="filtros-tienda"
            className="lnk on p-0 text-[15px] text-accent"
          >
            Filtrar y ordenar
          </button>
        </div>

        {filtersOpen && (
          <div id="filtros-tienda" className="mb-6 flex flex-wrap items-center gap-[30px] bg-soft p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-body text-text-muted">Color</span>
              <button type="button" className={chipCls(colorFilter === 'all')} aria-pressed={colorFilter === 'all'} onClick={() => setColorFilter('all')}>
                Todos
              </button>
              {colorChips.map((c) => (
                <button key={c.key} type="button" className={chipCls(colorFilter === c.key)} aria-pressed={colorFilter === c.key} onClick={() => setColorFilter(c.key)}>
                  <i className="h-3.5 w-3.5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]" style={{ background: swatchBackground({ hex: c.hex }) }} />
                  {c.name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <label htmlFor="orden-tienda" className="font-body text-text-muted">Ordenar</label>
              <select
                id="orden-tienda"
                value={order}
                onChange={(e) => setOrder(e.target.value as SortKey)}
                className="min-h-10 border border-line bg-white px-2.5 font-body text-[15px] text-ink"
              >
                <option value="dest">Destacados</option>
                <option value="asc">Precio: menor a mayor</option>
                <option value="desc">Precio: mayor a menor</option>
              </select>
            </div>
            <span className="font-body text-text-muted" aria-live="polite">
              {shown.length} {shown.length === 1 ? 'producto' : 'productos'}
            </span>
          </div>
        )}

        {loading ? (
          <div className={`grid gap-x-5 gap-y-9 max-[700px]:gap-x-3 max-[700px]:gap-y-7 ${gridCols}`}>
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p className="py-16 text-center font-body text-text-muted">
            {entries.length === 0 ? 'Pronto habrá piezas en esta sección.' : 'No hay productos en ese color.'}
          </p>
        ) : (
          <div className={`grid gap-x-5 gap-y-9 max-[700px]:gap-x-3 max-[700px]:gap-y-7 ${gridCols}`}>
            {shown.map((e) => (
              <ProductCard key={entryKey(e)} product={e.product} initialVariantId={e.variantId} />
            ))}
          </div>
        )}

        {comparison ? <ToteVsBackpack tote={comparison.tote} backpack={comparison.backpack} /> : <div className="h-20" />}
      </div>
    </div>
  );
}

export default function Catalog(props: CatalogProps) {
  return (
    <AppProviders>
      <CatalogContent {...props} />
    </AppProviders>
  );
}
