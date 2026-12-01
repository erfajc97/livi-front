import { useQuery } from '@tanstack/react-query';
import { fetchProducts } from '@/app/tanstack-queries/productsQuery';
import { fetchCategoryList, type CategoryLite } from '../lib/categories';
import type { Product } from '@/app/types/global.types';

/**
 * Todo el catálogo en una sola petición (la API limita a 100), más vendidos
 * primero (`salesCount` real). Home, tienda y regalos comparten esta clave: una
 * sola llamada por página.
 */
export function useShopProducts(initialProducts?: Product[]) {
  return useQuery<Product[]>({
    queryKey: ['catalog-shop', 'all'],
    queryFn: async () =>
      (await fetchProducts({ limit: 100, page: 1, sortBy: 'salesCount', sortOrder: 'DESC' })).content,
    initialData: initialProducts && initialProducts.length ? initialProducts : undefined,
  });
}

export function useShopCategories(initialCategories?: CategoryLite[]) {
  return useQuery<CategoryLite[]>({
    queryKey: ['categories', 'lite'],
    queryFn: fetchCategoryList,
    initialData: initialCategories && initialCategories.length ? initialCategories : undefined,
    staleTime: 5 * 60_000,
  });
}
