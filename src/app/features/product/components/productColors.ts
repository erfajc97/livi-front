import type { Product } from '@/app/types/global.types';
import { colorHex } from '@/app/helpers/colorHex';

/**
 * Colores de un producto, derivados de sus variantes reales (API).
 * Una "tarjeta por color": el catálogo y el home expanden cada producto en
 * una entrada por color (ver `expandByColor`).
 */
export interface ProductColor {
  /** Clave estable del color (nombre normalizado). */
  key: string;
  name?: string;
  /** Tono del cuero. */
  hex: string;
  /** Tono del herraje, si la variante lo trae (muestra de dos tonos). */
  hardwareHex?: string;
  /** Variante que se añade al carrito / abre la ficha para este color. */
  variantId: string;
  price: number;
  /** Stock propio del color (si lo lleva). */
  stock?: number;
  /** Primera foto del color. */
  imageUrl?: string;
  /** Galería del color (1ª = tarjeta, 2ª = hover), si la API la trae. */
  images: string[];
}

const norm = (s?: string) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

type RawFormat = {
  id: string;
  name?: string;
  price: number;
  imageUrl?: string;
  colorHex?: string;
  stock?: number;
  hardwareHex?: string;
};

export function getProductColors(product: Product): ProductColor[] {
  const variants = product.variants ?? [];
  const formats: RawFormat[] = (
    product.formats && product.formats.length
      ? (product.formats as RawFormat[])
      : variants.map((v) => ({
          id: String(v.id),
          name: v.name,
          price: Number(v.price),
          imageUrl: v.images?.[0]?.url,
          colorHex: v.colorHex,
          stock: v.availableQuantity,
        }))
  ).filter((f) => Number(f.price) > 0);

  // Agrupa por color: si hay combos color×talla, queda una sola muestra.
  const groups = new Map<string, RawFormat[]>();
  for (const f of formats) {
    const key = norm(f.name) || norm(f.colorHex) || 'unico';
    const list = groups.get(key);
    if (list) list.push(f);
    else groups.set(key, [f]);
  }

  return [...groups.entries()].map(([key, list]) => {
    // Representante: el más barato con stock; si no hay, el más barato.
    const sorted = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    const rep = sorted.find((f) => f.stock == null || f.stock > 0) ?? sorted[0];
    const hasStockInfo = list.some((f) => f.stock != null);
    const stock = hasStockInfo ? list.reduce((n, f) => n + Number(f.stock ?? 0), 0) : undefined;
    const variantImages = (variants.find((v) => String(v.id) === String(rep.id))?.images ?? [])
      .map((i) => i.url)
      .filter(Boolean);
    const images = variantImages.length ? variantImages : rep.imageUrl ? [rep.imageUrl] : [];
    return {
      key,
      name: rep.name,
      hex: rep.colorHex ?? colorHex(rep.name),
      hardwareHex: rep.hardwareHex || undefined,
      variantId: String(rep.id),
      price: Number(rep.price),
      stock,
      imageUrl: images[0] ?? rep.imageUrl,
      images,
    };
  });
}

/** Fondo de la muestra: dos tonos (cuero + herraje) o solo el color. */
export function swatchBackground(color: Pick<ProductColor, 'hex' | 'hardwareHex'>): string {
  return color.hardwareHex
    ? `linear-gradient(135deg, ${color.hex} 50%, ${color.hardwareHex} 50%)`
    : color.hex;
}

export interface ColorEntry {
  product: Product;
  /** Variante del color; `undefined` si el producto no tiene colores. */
  variantId?: string;
  colorKey?: string;
  colorName?: string;
  colorHex?: string;
  /** Precio del color (para ordenar). */
  price?: number;
}

/** Una entrada por color de cada producto (conserva el orden recibido). */
export function expandByColor(products: Product[]): ColorEntry[] {
  return products.flatMap((product) => {
    const colors = getProductColors(product);
    if (colors.length === 0) return [{ product }];
    return colors.map((c) => ({
      product,
      variantId: c.variantId,
      colorKey: c.key,
      colorName: c.name,
      colorHex: c.hex,
      price: c.price,
    }));
  });
}

/** Clave para `key` de React. */
export const entryKey = (e: ColorEntry) => `${e.product.id}-${e.colorKey ?? 'x'}`;
