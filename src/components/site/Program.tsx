import { useLayoutEffect, useRef } from "react";
import { CalendarDays, Clock, MapPin, Shirt } from "lucide-react";
import { gsap, reducedMotion } from "@/lib/gsap";
import { fmtDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { EventItem } from "@/lib/types";

function EventCard({ e, i, onInvite }: { e: EventItem; i: number; onInvite: () => void }) {
  const guest = useStore((s) => s.guest);
  const showAddr = !e.addressGuestsOnly || guest?.events.some((x) => x.id === e.id);
  const tilt = (ev: React.PointerEvent<HTMLElement>) => {
    if (ev.pointerType !== "mouse") return; // pas d'inclinaison au doigt
    const r = ev.currentTarget.getBoundingClientRect();
    gsap.to(ev.currentTarget, { rotateY: ((ev.clientX - r.left) / r.width - 0.5) * 8, rotateX: -((ev.clientY - r.top) / r.height - 0.5) * 8, duration: 0.5 });
  };
  return (
    <article onPointerMove={tilt} onPointerLeave={(ev) => gsap.to(ev.currentTarget, { rotateX: 0, rotateY: 0, duration: 0.6 })}
      className="group flex w-[min(440px,84vw)] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-ivory/10 bg-night2 [transform-style:preserve-3d]" style={{ perspective: 900 }}>
      <div className="relative aspect-[16/10] overflow-hidden [@media(max-height:760px)]:aspect-[16/8]">
        <img src={e.image} alt={e.name} loading="lazy" className="h-full w-full object-cover transition duration-[1.2s] ease-silk group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-night2 via-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-ivory px-3 py-1 text-xs font-bold text-night">{fmtDate(e.date, { weekday: "short", day: "numeric", month: "short" })}</span>
        <span className="absolute right-4 top-3 font-serif text-6xl italic text-ivory/25">0{i + 1}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3 className="cine text-[42px]">{e.name}</h3>
        <p className="text-[15px] text-ivory/70">{e.description}</p>
        <ul className="space-y-1.5 text-sm text-ivory/85">
          <li className="flex gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0 text-gold2" />{fmtDate(e.date)}</li>
          <li className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-gold2" />{e.start}{e.end && ` – ${e.end}`}</li>
          <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-gold2" />{e.venue}{showAddr && e.address ? ` · ${e.address}` : ""}, {e.city}{!showAddr && <em className="text-ivory/50"> (adresse dans votre invitation)</em>}</li>
          <li className="flex gap-2"><Shirt size={16} className="mt-0.5 shrink-0 text-gold2" />{e.dressCode}</li>
        </ul>
        {e.info && <p className="text-[13px] text-ivory/55">{e.info}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-5 border-t border-ivory/10 pt-4">
          {showAddr && e.mapsUrl && <a href={e.mapsUrl} target="_blank" rel="noopener" className="lnk text-gold2">Itinéraire →</a>}
          <button onClick={onInvite} className="lnk">Confirmer ma présence</button>
        </div>
      </div>
    </article>
  );
}

/** Programme : sur ordinateur, la section s'épingle et les cartes défilent horizontalement au scroll. */
export default function Program({ events, onInvite }: { events: EventItem[]; onInvite: () => void }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      // épinglé seulement si l'écran est assez large ET assez haut (sinon défilement natif au doigt)
      mm.add("(min-width: 900px) and (min-height: 700px)", () => {
        const dist = () => Math.max(0, track.current!.scrollWidth - track.current!.clientWidth + 80);
        gsap.to(track.current, {
          x: () => -dist(), ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true },
        });
        gsap.from(".js-evt > *", { y: 80, opacity: 0, rotate: 3, stagger: 0.12, duration: 1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      });
    }, root);
    return () => ctx.revert();
  }, [events.length]);

  return (
    <section ref={root} id="programme" className="relative flex min-h-svh flex-col justify-center overflow-hidden bg-night py-20 text-ivory">
      <div className="wrap mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="script text-4xl text-gold2">Save the date</p>
          <h2 className="h-title">Programme</h2>
        </div>
        <p className="max-w-[40ch] text-ivory/70">Trois moments, trois ambiances. Votre invitation indique ceux auxquels vous êtes convié(e).</p>
      </div>
      <div ref={track} className="js-evt no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-[max(5vw,18px)] pb-4 [@media(min-width:900px)_and_(min-height:700px)]:overflow-visible">
        {events.map((e, i) => <EventCard key={e.id} e={e} i={i} onInvite={onInvite} />)}
        <div className="hidden w-[min(380px,80vw)] shrink-0 flex-col justify-center gap-4 rounded-3xl border border-dashed border-ivory/20 p-8 min-[900px]:flex">
          <p className="script text-5xl text-gold2">On vous attend</p>
          <p className="text-ivory/70">Confirmez votre présence en quelques secondes depuis votre invitation personnelle.</p>
          <button className="btn-light self-start" onClick={onInvite}>Répondre</button>
        </div>
      </div>
    </section>
  );
}
