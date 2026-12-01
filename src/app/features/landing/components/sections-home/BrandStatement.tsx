import { WRAP } from './homeHelpers';

/** Frase de marca con el caballito. */
export default function BrandStatement() {
  return (
    <section className="pb-[clamp(48px,6vw,88px)] pt-5">
      <div className={`${WRAP} mx-auto max-w-[860px] text-center`}>
        <span className="livi-horse mb-[18px] text-accent" aria-hidden />
        <p className="mb-[1em] font-heading text-[clamp(20px,1.8vw,26px)] leading-[1.5] [-webkit-text-stroke:0.012em_currentColor]">
          Tu LIVI es más que una pañalera: es la pieza que acompaña tu nueva rutina. Cuero genuino, hecho a mano en
          Ecuador y pensado para seguir contigo cuando la etapa termine.
        </p>
        <a href="/nuestra-historia" className="lnk on text-accent">Conoce LIVI</a>
      </div>
    </section>
  );
}
