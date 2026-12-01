import { formatCurrency } from '@/app/helpers/formatCurrency';
import type { Product } from '@/app/types/global.types';
import { getProductColors } from '@/app/features/product/components/productColors';
import { productUrl } from '@/app/helpers/productUrl';

interface Props {
  tote: Product;
  backpack: Product;
}

const imageOf = (p: Product) =>
  (p.images ?? [])
    .map((i: any) => (typeof i === 'string' ? i : i?.url))
    .find(Boolean) || p.image || p.imageUrl;

const fromPrice = (p: Product) => {
  const colors = getProductColors(p);
  const prices = colors.map((c) => c.price).filter((n) => n > 0);
  const min = prices.length ? Math.min(...prices) : Number(p.minFormatPrice ?? p.price ?? 0);
  return min > 0 ? formatCurrency(min) : '—';
};

/**
 * "¿Tote o mochila?" — tabla comparativa derivada de los dos productos reales.
 * Solo muestra filas con datos que existen en la API (nada inventado).
 */
export default function ToteVsBackpack({ tote, backpack }: Props) {
  const colorNames = (p: Product) =>
    getProductColors(p)
      .map((c) => c.name)
      .filter(Boolean)
      .join(', ') || '—';
  const sizes = (p: Product) => (p.sizes && p.sizes.length ? p.sizes.join(', ') : '—');
  const hasSizes = Boolean(tote.sizes?.length || backpack.sizes?.length);

  const rows: [string, string, string][] = [
    ['Es una', 'Pañalera tote', 'Mochila'],
    ['Colores', colorNames(tote), colorNames(backpack)],
    ...(hasSizes ? ([['Tallas', sizes(tote), sizes(backpack)]] as [string, string, string][]) : []),
    ['Desde', fromPrice(tote), fromPrice(backpack)],
  ];

  return (
    <section className="py-[clamp(48px,6vw,88px)]" aria-labelledby="tote-o-mochila">
      <h2 id="tote-o-mochila" className="mb-[22px] text-[clamp(28px,2.6vw,38px)]">
        ¿Tote o mochila?
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-body text-[15px]">
          <thead>
            <tr>
              <th className="border-b border-line p-4 text-left" />
              {[tote, backpack].map((p) => (
                <th key={p.id} className="border-b border-line p-4 text-left align-top font-heading text-[22px] font-normal [-webkit-text-stroke:0.018em_currentColor]">
                  <a href={productUrl(p)} className="block no-underline">
                    {imageOf(p) && (
                      <img src={imageOf(p)} alt="" loading="lazy" className="mb-2.5 aspect-[4/5] w-[110px] bg-card object-cover" />
                    )}
                    {p.name}
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b]) => (
              <tr key={label}>
                <th className="w-1/4 border-b border-line p-4 text-left align-top font-medium text-text-muted">{label}</th>
                <td className="border-b border-line p-4 align-top">{a}</td>
                <td className="border-b border-line p-4 align-top">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
