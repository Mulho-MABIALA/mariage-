import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** Curseur doré (ordinateur uniquement) qui grossit sur les éléments cliquables. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const xd = gsap.quickTo(dot.current, "x", { duration: 0.1 }), yd = gsap.quickTo(dot.current, "y", { duration: 0.1 });
    const xr = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3" }), yr = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3" });
    const move = (e: PointerEvent) => {
      xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
      const hot = (e.target as Element)?.closest?.("a,button,[data-cursor]");
      gsap.to(ring.current, { scale: hot ? 1.9 : 1, opacity: 1, duration: 0.3 });
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, []);
  return (
    <>
      <div ref={dot} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[400] -ml-1 -mt-1 size-2 rounded-full bg-gold2 mix-blend-difference max-md:hidden" />
      <div ref={ring} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[400] -ml-5 -mt-5 size-10 rounded-full border border-gold2/70 opacity-0 mix-blend-difference max-md:hidden" />
    </>
  );
}
