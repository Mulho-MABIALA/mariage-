import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Bandeau de texte infini qui accélère et s'incline avec la vitesse du scroll. */
export default function Marquee({ text, dark = false }: { text: string; dark?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const loop = gsap.to(track.current, { xPercent: -50, repeat: -1, duration: 28, ease: "none" });
      const skew = gsap.quickTo(track.current, "skewX", { duration: 0.4 });
      ScrollTrigger.create({
        trigger: track.current, start: "top bottom", end: "bottom top",
        onUpdate: (s) => {
          const v = s.getVelocity();
          loop.timeScale(gsap.utils.clamp(-6, 6, 1 + v / 400) * (s.direction === -1 ? -1 : 1));
          skew(gsap.utils.clamp(-12, 12, v / -300));
          gsap.to(loop, { timeScale: s.direction === -1 ? -1 : 1, duration: 1.2, overwrite: true, delay: 0.1 });
        },
      });
    });
    return () => ctx.revert();
  }, []);
  const item = (
    <span className="flex shrink-0 items-center gap-10 pr-10">
      {Array.from({ length: 4 }).map((_, i) => (
        <span key={i} className="flex items-center gap-10"><span className="cine">{text}</span><span className="text-gold">✦</span></span>
      ))}
    </span>
  );
  return (
    <div className={`overflow-hidden py-8 ${dark ? "bg-night text-ivory" : "bg-paper text-night"}`} aria-hidden>
      <div ref={track} className="flex w-max whitespace-nowrap text-[clamp(40px,7vw,110px)]">{item}{item}</div>
    </div>
  );
}
