import axiosInstance from '@/app/config/axiosConfig';
import { API_ENDPOINTS } from '@/app/api/endpoints';

/** Categorías que la tienda publica como secciones propias. */
export type CategoryKind = 'panaleras' | 'mochilas';

export interface CategoryLite {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  activeProductCount: number;
}

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Clasifica una categoría por nombre (no depende de IDs por entorno). */
export function categoryKind(name: string): CategoryKind | null {
  const n = normalize(name);
  if (/panal|diaper/.test(n)) return 'panaleras';
  if (/mochila|backpack/.test(n)) return 'mochilas';
  return null;
}

export function findCategory(list: CategoryLite[], kind: CategoryKind): CategoryLite | undefined {
  return list.find((c) => categoryKind(c.name) === kind);
}

/** Categorías de la API (server o cliente). Accesorios sin productos no se publica. */
export async function fetchCategoryList(): Promise<CategoryLite[]> {
  try {
    const { data } = await axiosInstance.get(API_ENDPOINTS.CATEGORIES);
    const raw = data?.data?.data ?? data?.data ?? data ?? [];
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((c: any) => c && c.isActive !== false)
      .map((c: any) => ({
        id: Number(c.id),
        name: String(c.name ?? ''),
        slug: String(c.slug ?? normalize(String(c.name ?? ''))),
        imageUrl: c.imageUrl ?? null,
        activeProductCount: Number(c.activeProductCount ?? 0),
      }));
  } catch {
    return [];
  }
}
