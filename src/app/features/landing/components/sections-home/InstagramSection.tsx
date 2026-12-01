import { WRAP, SEC } from './homeHelpers';

/**
 * Fila de Instagram — "Únete a la comunidad".
 *
 * No usamos la API de Instagram (requiere app de Meta y tokens que caducan):
 * las fotos son curadas y viven en /productos y /brand; cada una enlaza al
 * perfil. El handle se puede cambiar desde aquí cuando LIVI confirme su cuenta.
 */
const INSTAGRAM_URL = 'https://www.instagram.com/livi.ecuador';
const INSTAGRAM_HANDLE = '@Livi.ecuador';

interface IgPost {
  url: string;
  image: string;
}

/* Selección general de marca. Un producto puede traer sus propios posts desde
   el admin ("Instagram de la ficha"). */
const DEFAULT_POSTS: IgPost[] = [
  { url: INSTAGRAM_URL, image: '/productos/marca-familia.jpg' },
  { url: INSTAGRAM_URL, image: '/productos/noe-lifestyle-1.jpg' },
  { url: INSTAGRAM_URL, image: '/productos/marca-taller.jpg' },
  { url: INSTAGRAM_URL, image: '/productos/marca-empaque.jpg' },
  { url: INSTAGRAM_URL, image: '/brand/02-navidad-arbol-d.webp' },
];

interface InstagramSectionProps {
  /** Posts propios del producto ({ url, image }); vacío = selección de marca. */
  posts?: IgPost[];
}

export default function InstagramSection({ posts }: InstagramSectionProps) {
  const items = (posts?.length ? posts : DEFAULT_POSTS).filter((p) => p.image).slice(0, 5);

  return (
    <section className={SEC} aria-labelledby="ig-comunidad">
      <div className={WRAP}>
        <div className="mb-[26px] flex items-baseline justify-between gap-5">
          <h2 id="ig-comunidad" className="text-[clamp(28px,2.6vw,38px)]">
            Únete a la comunidad{' '}
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading [-webkit-text-stroke:0.012em_currentColor] hover:text-accent"
            >
              {INSTAGRAM_HANDLE}
            </a>
          </h2>
        </div>

        <div className="grid grid-cols-5 gap-1.5 max-[960px]:grid-cols-3 max-[960px]:[&>a:nth-child(n+4)]:hidden">
          {items.map((post) => (
            <a
              key={`${post.url}-${post.image}`}
              href={post.url || INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ver en Instagram de LIVI"
              className="block overflow-hidden bg-card"
            >
              <img src={post.image} alt="" loading="lazy" className="aspect-square w-full object-cover" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
