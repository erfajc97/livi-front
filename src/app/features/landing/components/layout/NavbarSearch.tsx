import { useEffect, useMemo, useRef, useState } from 'react';
import { useProductsQuery } from '@/app/tanstack-queries/productsQuery';
import { formatCurrency } from '@/app/helpers/formatCurrency';
import { productUrl } from '@/app/helpers/productUrl';
import type { Product } from '@/app/types/global.types';
import { IconClose } from './NavIcons';

interface NavbarSearchProps {
  open: boolean;
  onClose: () => void;
}

/* ── Sinónimos (pedido del cliente) ─────────────────────────────────────── */
const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** Palabra → término de producto que se envía a la API. */
const PRODUCT_SYN: Record<string, string> = {
  panalera: 'olivia', tote: 'olivia', cartera: 'olivia', bolso: 'olivia', olivia: 'olivia',
  mochila: 'noe', backpack: 'noe', noe: 'noe', papa: 'noe', viaje: 'noe',
};
/** Palabra → color (se filtra por el nombre de la variante). */
const COLOR_SYN: Record<string, string> = {
  negro: 'negro', negra: 'negro', black: 'negro',
  beige: 'beige', crema: 'beige',
  espresso: 'espresso', cafe: 'espresso', marron: 'espresso', chocolate: 'espresso',
};

function lev(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return d[a.length][b.length];
}

const minPriceOf = (p: Product) => {
  if (p.minFormatPrice) return p.minFormatPrice;
  const prices = (p.variants ?? []).map((v) => v.price).filter((n) => n > 0);
  return prices.length ? Math.min(...prices) : (p.price ?? 0);
};

const variantNames = (p: Product): string[] =>
  [...(p.variants ?? []).map((v) => v.name), ...(p.formats ?? []).map((f) => f.name)]
    .filter((n): n is string => !!n)
    .map(norm);

const SUGGESTIONS = ['Tote espresso', 'Mochila negra', 'Regalo'];

/**
 * Buscador en panel superior: sugerencias, resultados en vivo (API real) con
 * sinónimos y "¿Quisiste decir…?" por distancia de edición. Es controlado:
 * la cabecera decide cuándo se abre (icono de escritorio y de móvil).
 */
export default function NavbarSearch({ open, onClose }: NavbarSearchProps) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // "Lo más visto" / vocabulario: catálogo corto, solo cuando el panel abre.
  const { data: catalog } = useProductsQuery({ queryParams: { limit: 24 }, enabled: open });
  const catalogItems = catalog?.content ?? [];

  // Interpretación de la consulta: corrección, producto y color.
  const parsed = useMemo(() => {
    const words = norm(debounced).split(/\s+/).filter(Boolean);
    const vocab = [
      ...Object.keys(PRODUCT_SYN),
      ...Object.keys(COLOR_SYN),
      'regalo',
      ...catalogItems.flatMap((p) => norm(p.name).split(/\s+/)).filter((w) => w.length > 3),
    ];
    const fixed: string[] = [];
    const corrected = words.map((w) => {
      if (vocab.includes(w) || w.length <= 3) return w;
      let best: string | null = null;
      let bd = 3;
      for (const v of vocab) {
        const d = lev(w, v);
        if (d < bd) { bd = d; best = v; }
      }
      if (best && bd <= 2) { fixed.push(best); return best; }
      return w;
    });
    const productTerms = [...new Set(corrected.map((w) => PRODUCT_SYN[w]).filter(Boolean))];
    const colors = [...new Set(corrected.map((w) => COLOR_SYN[w]).filter(Boolean))];
    const free = corrected.filter((w) => !PRODUCT_SYN[w] && !COLOR_SYN[w] && w !== 'regalo');
    const gift = corrected.includes('regalo');
    // Término que viaja a la API: producto sinónimo > palabras libres.
    const apiTerm = productTerms.length
      ? productTerms.join(' ')
      : free.length
        ? free.join(' ')
        : '';
    return { corrected, fixed, colors, gift, apiTerm };
  }, [debounced, catalogItems]);

  const active = debounced.length >= 2;
  const fetchTerm = parsed.apiTerm || (parsed.colors.length || parsed.gift ? '' : debounced);
  const { data, isFetching } = useProductsQuery({
    queryParams: { search: fetchTerm || undefined, limit: 12 },
    enabled: open && active && !parsed.gift,
  });

  let results: Product[] = parsed.gift ? catalogItems : (data?.content ?? []);
  if (parsed.colors.length && !parsed.gift) {
    results = results.filter((p) => {
      const names = variantNames(p);
      return parsed.colors.some((c) => names.some((n) => n.includes(c)));
    });
  }
  results = results.slice(0, 5);

  const label = !active
    ? 'Lo más visto'
    : parsed.gift
      ? 'Todas las piezas llegan listas para regalar'
      : results.length
        ? `${results.length} resultado${results.length > 1 ? 's' : ''}`
        : isFetching ? 'Buscando…' : 'Sin resultados';

  const shown = active ? results : catalogItems.slice(0, 5);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buscar"
      aria-hidden={!open}
      {...(open ? {} : ({ inert: '' } as object))}
      onClick={onClose}
      className={`fixed inset-0 z-[62] bg-[rgba(20,14,12,.38)] transition-opacity duration-[240ms] ease-livi ${
        open ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div
        className="max-h-[100dvh] overflow-y-auto bg-white pb-9 pt-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto max-w-[1440px] px-[clamp(18px,3.6vw,40px)]">
          <div className="flex items-center gap-4">
            <label htmlFor="livi-q" className="flex-none font-heading text-[18px] [-webkit-text-stroke:.012em_currentColor]">
              Buscar
            </label>
            <input
              id="livi-q"
              ref={inputRef}
              type="search"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tote espresso, mochila negra, regalo…"
              className="w-full border-0 border-b border-ink bg-transparent py-2.5 font-heading text-[clamp(24px,2.6vw,34px)] text-ink outline-none placeholder:text-text-muted/70"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar búsqueda"
              className="inline-flex h-10 w-10 flex-none items-center justify-center [&_svg]:h-5 [&_svg]:w-5"
            >
              <IconClose />
            </button>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-[220px_1fr] md:gap-10">
            <div>
              <p className="m-0 mb-2 text-[13px] text-text-muted">Sugerencias</p>
              <ul className="m-0 list-none p-0">
                {SUGGESTIONS.map((s) => (
                  <li key={s} className="py-1.5">
                    <button
                      type="button"
                      onClick={() => setQ(s)}
                      className="lnk border-0 bg-transparent p-0 text-left text-base"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div aria-live="polite">
              <p className="m-0 mb-3 text-[13px] text-text-muted">
                {label}
                {active && parsed.fixed.length > 0 && !parsed.gift && (
                  <>
                    {' · ¿Quisiste decir '}
                    <button
                      type="button"
                      onClick={() => setQ(parsed.corrected.join(' '))}
                      className="lnk text-accent"
                    >
                      “{parsed.corrected.join(' ')}”
                    </button>
                    ?
                  </>
                )}
              </p>

              {active && !isFetching && results.length === 0 && !parsed.gift ? (
                <p className="m-0 text-sm text-text-muted">
                  Prueba con “tote”, “mochila” o “negro”.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                  {shown.map((p) => (
                    <a
                      key={p.id}
                      href={productUrl(p)}
                      onClick={onClose}
                      className="text-sm no-underline"
                    >
                      <div className="mb-2 aspect-[4/5] overflow-hidden bg-card">
                        {(p.image || p.imageUrl) && (
                          <img
                            src={p.image || p.imageUrl}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <span className="block truncate">{p.name}</span>
                      <span className="text-text-muted">Desde {formatCurrency(minPriceOf(p))}</span>
                    </a>
                  ))}
                </div>
              )}

              {active && !parsed.gift && (
                <a
                  href={`/catalogo?search=${encodeURIComponent(debounced)}`}
                  onClick={onClose}
                  className="lnk mt-5 inline-block text-[13px] uppercase tracking-[0.16em] text-accent"
                >
                  Ver todos los resultados
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
