/** Bloque partido 50/50: regalo listo para abrir (caja LIVI) → /regalos. */
export default function GiftSplit() {
  return (
    <section className="grid min-[961px]:min-h-[520px] min-[961px]:grid-cols-2" aria-labelledby="regalo-listo">
      <div className="flex flex-col items-center justify-center bg-soft p-[clamp(40px,6vw,90px)] text-center">
        <h2 id="regalo-listo" className="text-[clamp(28px,2.6vw,38px)]">Regálala lista para abrir</h2>
        <p className="mb-[26px] mt-4 max-w-[420px]">
          Caja LIVI, tissue a rayas y tu mensaje escrito a mano en la tarjeta. Sin precios dentro y sin costo.
        </p>
        <a href="/regalos" className="btn-livi">Comprar regalos</a>
      </div>
      <div className="max-[960px]:-order-1 min-[961px]:order-last">
        <img
          src="/brand/empaque.webp"
          alt="Caja LIVI beige con faja burgundy, tissue a rayas y dust bag"
          loading="lazy"
          className="h-full w-full object-cover max-[960px]:aspect-[4/5] max-[960px]:h-auto"
        />
      </div>
    </section>
  );
}
