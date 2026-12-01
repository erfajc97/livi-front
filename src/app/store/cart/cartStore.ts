import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  /** Nombre de la variante (color): "Negro", "Espresso"… */
  variationName?: string;
  /** Talla elegida (productos con tallas). */
  size?: string;
  image: string;
  price: number;
  quantity: number;
  /** Máximo de unidades que se pueden pedir (stock). undefined = sin límite. */
  maxQty?: number;
  /** Unidades realmente en stock. */
  stockAvailable?: number;
}

const clampQty = (qty: number, max?: number) =>
  max != null ? Math.max(1, Math.min(qty, max)) : Math.max(1, qty);

interface CartState {
  items: CartItem[];
  /** Pedido de regalo: sin precios y con tarjeta escrita a mano. */
  isGift: boolean;
  giftMessage: string;
  isDrawerOpen: boolean;
  _hasHydrated?: boolean;

  // Computed
  total: () => number;
  itemCount: () => number;

  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (variantId: string) => void;
  updateQty: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  setGift: (isGift: boolean, message?: string) => void;
  setDrawerOpen: (open: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isGift: false,
      giftMessage: '',
      isDrawerOpen: false,
      _hasHydrated: false,

      total: () =>
        get().items.reduce((acc, item) => acc + item.price * item.quantity, 0),

      itemCount: () =>
        get().items.reduce((acc, item) => acc + item.quantity, 0),

      addItem: (newItem) => {
        set((state) => {
          const existing = state.items.find((i) => i.variantId === newItem.variantId);
          if (existing) {
            const max = newItem.maxQty ?? existing.maxQty;
            return {
              items: state.items.map((i) =>
                i.variantId === newItem.variantId
                  ? { ...i, maxQty: max, quantity: clampQty(i.quantity + newItem.quantity, max) }
                  : i
              ),
            };
          }
          return { items: [...state.items, { ...newItem, quantity: clampQty(newItem.quantity, newItem.maxQty) }] };
        });
      },

      removeItem: (variantId) => {
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        }));
      },

      updateQty: (variantId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(variantId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: clampQty(quantity, i.maxQty) } : i
          ),
        }));
      },

      clearCart: () => set({ items: [], isGift: false, giftMessage: '' }),

      setGift: (isGift, message) =>
        set((state) => ({
          isGift,
          giftMessage: isGift ? (message ?? state.giftMessage).slice(0, 180) : '',
        })),

      setDrawerOpen: (open) => set({ isDrawerOpen: open }),

      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
    }),
    {
      name: 'livi-cart',
      storage: typeof window !== 'undefined' ? createJSONStorage(() => localStorage) : undefined,
      // Solo persistir items (no el estado del drawer)
      partialize: (state) => ({ items: state.items, isGift: state.isGift, giftMessage: state.giftMessage }),
      // Marcar como hidratado cuando se rehydrate desde localStorage
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHasHydrated(true);
        }
      },
    }
  )
);
