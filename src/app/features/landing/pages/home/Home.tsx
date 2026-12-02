import { useMemo } from 'react';
import AppProviders from '@/app/providers/AppProviders';
import { expandByColor } from '@/app/features/product/components/productColors';
import { useShopCategories, useShopProducts } from '@/app/features/catalog/hooks/useShopProducts';
import { findCategory, type CategoryLite } from '@/app/features/catalog/lib/categories';
import type { Product } from '@/app/types/global.types';
import BestSellersRail from '../../components/sections-home/BestSellersRail';
import GiftSplit from '../../components/sections-home/GiftSplit';
import ModelBlock from '../../components/sections-home/ModelBlock';
import NewsletterSection from '../../components/sections-home/NewsletterSection';
import CategoryTiles, { type CategoryTile } from '../../components/sections-home/CategoryTiles';
import BrandStatement from '../../components/sections-home/BrandStatement';
import CompleteLook from '../../components/sections-home/CompleteLook';
import InstagramSection from '../../components/sections-home/InstagramSection';
import { useLandingSectionsActiveQuery } from '@/app/tanstack-queries/landingSectionsQuery';
import { galleryOf } from '../../components/sections-home/homeHelpers';

interface HomeProps {
  /** Resueltos en el servidor (más vendidos primero) para pintar sin esqueleto. */
  initialProducts?: Product[];
  initialCategories?: CategoryLite[];
}

/**
 * Home LIVI (prototipo): portada (en index.astro) → más vendidos → regalo →
 * modelo destacado → comunidad → mosaicos → frase de marca → completa el look →
 * Instagram. Todo sale de la API: los más vendidos por `salesCount` real.
 */
function HomeContent({ initialProducts, initialCategories }: HomeProps) {
  const { data: products = [], isLoading } = useShopProducts(initialProducts);
  const { data: categories = [] } = useShopCategories(initialCategories);

  const { data: sections = [] } = useLandingSectionsActiveQuery('home');
  const productSections = sections.filter((s) => (s.type ?? 'products') === 'products' && s.products.length > 0);
  const tilesSection = sections.find((s) => s.type === 'categories' && (s.items?.length ?? 0) > 0);
  const lookSection = sections.find((s) => s.type === 'look');

  const data = useMemo(() => {
    const active = products.filter((p) => p.isActive !== false);
    const pan = findCategory(categories, 'panaleras');
    const moc = findCategory(categories, 'mochilas');
    const panProducts = pan ? active.filter((p) => p.categoryId === pan.id) : [];
    const mocProducts = moc ? active.filter((p) => p.categoryId === moc.id) : [];

    // Más vendidos: tarjetas por color de los productos con más ventas.
    const rail = expandByColor(active.slice(0, 6)).slice(0, 12);

    const tileOf = (
      key: CategoryTile['key'],
      title: string,
      cat: CategoryLite | undefined,
      list: Product[],
    ): CategoryTile | null => {
      const lead = list[0];
      const gallery = lead ? galleryOf(lead) : [];
      const image = gallery[1] ?? gallery[0] ?? cat?.imageUrl ?? null;
      if (!image) return null;
      return { key, title, href: `/catalogo/${key}`, image, alt: lead ? `${lead.name}` : title };
    };
    const tiles = [
      tileOf('panaleras', 'Pañaleras', pan, panProducts),
      tileOf('mochilas', 'Mochilas', moc, mocProducts),
    ].filter((t): t is CategoryTile => t !== null);

    // Completa el look: la más vendida de cada categoría; si falta una, se
    // completa con las más vendidas del catálogo.
    const look = [panProducts[0], mocProducts[0]].filter((p): p is Product => Boolean(p));
    for (const p of active) {
      if (look.length >= 2) break;
      if (!look.some((l) => l.id === p.id)) look.push(p);
    }

    return { rail, featured: active[0], tiles, look };
  }, [products, categories]);

  return (
    <div className="bg-bg">
      {(isLoading || data.rail.length > 0) && <BestSellersRail entries={data.rail} isLoading={isLoading} />}
      {productSections.map((s) => (
        <BestSellersRail
          key={s.id}
          id={`seccion-${s.id}`}
          title={s.title}
          href={null}
          entries={expandByColor(s.products.filter((p) => p.isActive !== false))}
        />
      ))}
      <GiftSplit />
      {data.featured && <ModelBlock product={data.featured} />}
      <NewsletterSection />
      <CategoryTiles
        tiles={
          tilesSection
            ? (tilesSection.items ?? []).map((it, i) => ({
                key: `${tilesSection.id}-${i}`,
                title: it.label,
                href: it.href || '/catalogo',
                image: it.imageUrl,
                alt: it.label,
              }))
            : data.tiles
        }
      />
      <BrandStatement />
      <CompleteLook
        products={lookSection && lookSection.products.length ? lookSection.products : data.look}
        title={lookSection?.title}
        body={lookSection?.body}
        imageUrl={lookSection?.imageUrl}
      />
      <InstagramSection />
    </div>
  );
}

export default function Home(props: HomeProps) {
  return (
    <AppProviders>
      <HomeContent {...props} />
    </AppProviders>
  );
}
