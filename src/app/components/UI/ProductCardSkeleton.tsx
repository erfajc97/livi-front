/**
 * Esqueleto de ProductCard — misma geometría (foto 4:5 sobre #F4F2ED + nombre +
 * precio + muestras de color) para que la carga no haga saltar el layout.
 */
export default function ProductCardSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col motion-reduce:animate-none" aria-hidden="true">
      <div className="aspect-[4/5] w-full bg-card" />
      <div className="mt-3.5 h-5 w-4/5 bg-card" />
      <div className="mt-2 h-4 w-2/5 bg-card" />
      <div className="mt-3 flex gap-[9px]">
        <div className="h-[22px] w-[22px] rounded-full bg-card" />
        <div className="h-[22px] w-[22px] rounded-full bg-card" />
        <div className="h-[22px] w-[22px] rounded-full bg-card" />
      </div>
    </div>
  );
}
