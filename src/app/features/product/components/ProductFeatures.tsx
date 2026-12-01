import FitImage from '@/app/components/FitImage';
import type { Product } from '@/app/types/global.types';

interface ProductFeaturesProps {
  product: Product;
  /** Fotos del color elegido (la misma lista de la galería). */
  images: string[];
  colorName?: string;
}

/**
 * "Características y detalles" bajo la ficha (ref. prototipo .feats):
 * 3 fotos del color elegido — imágenes 2 a 4 de la variante (lifestyle,
 * detalle, interior).
 */
// TODO(cliente): textos propios por pieza (hoy títulos y cuerpos genéricos;
// las medidas y ventajas reales van en el acordeón del panel).
const FEATURE_TITLES = ['Para tu día a día', 'Cada detalle cuenta', 'Pensada por dentro'] as const;
const FEATURE_FALLBACK = [
  'Cuero genuino trabajado a mano por artesanos ecuatorianos.',
  'Costuras y herrajes revisados uno por uno en nuestro taller.',
  'Compartimentos organizadores para tener todo a la mano.',
] as const;

export default function ProductFeatures({ product, images, colorName }: ProductFeaturesProps) {
  const photos = images.filter(Boolean).slice(1, 4);
  if (photos.length === 0) return null;

  return (
    <section className="py-[clamp(48px,7vw,96px)]">
      <div className="mx-auto max-w-[1440px] px-[var(--m)]">
        <h2 className="mb-6 text-[clamp(28px,2.6vw,38px)]">Características y detalles</h2>
        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 min-[960px]:grid-cols-[1.4fr_1fr_1fr]">
          {photos.map((src, i) => (
            <div key={`${src}-${i}`} className={i === 0 ? 'sm:col-span-2 min-[960px]:col-span-1' : ''}>
              <div className={`overflow-hidden bg-card ${i === 0 ? 'aspect-[4/5]' : 'aspect-[4/3] sm:aspect-[4/5]'}`}>
                <FitImage
                  src={src}
                  alt={`${product.name}${colorName ? ` en ${colorName}` : ''}, ${FEATURE_TITLES[i].toLowerCase()}`}
                  loading="lazy"
                  className="h-full w-full"
                />
              </div>
              <h3 className="mb-2 mt-4 text-[22px]">{FEATURE_TITLES[i]}</h3>
              <p className="text-[15px] text-text-muted">{FEATURE_FALLBACK[i]}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
