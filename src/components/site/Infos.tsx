import { Phone } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { EventItem, SiteConfig } from "@/lib/types";
import { FadeUp, SplitTitle } from "./Reveal";

export default function Infos({ cfg, events }: { cfg: SiteConfig; events: EventItem[] }) {
  const guest = useStore((s) => s.guest);
  return (
    <section id="infos" className="band">
      <div className="wrap grid gap-12 md:grid-cols-[1.05fr_1fr]">
        <div className="relative min-h-[360px] overflow-hidden rounded-3xl">
          <img src={cfg.venueImage} alt="Lieu de réception" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <div>
          <SplitTitle className="h-title">Infos<br />pratiques</SplitTitle>
          <FadeUp className="mt-8">
            {events.map((e) => {
              const show = !e.addressGuestsOnly || guest?.events.some((x) => x.id === e.id);
              return (
                <div key={e.id} className="grid grid-cols-[110px_1fr] gap-3 border-t border-line py-4">
                  <b className="text-xs uppercase tracking-[0.12em] text-gold">{e.name}</b>
                  <p className="text-[15px]">{e.venue}<br />{show ? `${e.address}, ` : ""}{e.city} ({e.country})<br />{fmtDate(e.date)} · {e.start}
                    {show && e.mapsUrl && <><br /><a className="lnk mt-1 inline-block" href={e.mapsUrl} target="_blank" rel="noopener">Ouvrir dans Maps</a></>}
                    {!show && <><br /><em className="text-sm text-mute">Adresse communiquée aux invités de cet événement.</em></>}
                  </p>
                </div>
              );
            })}
          </FadeUp>
          <FadeUp className="mt-6 grid gap-3 sm:grid-cols-2">
            {cfg.contacts.map((c) => (
              <a key={c.label} href={`tel:${c.phone.replace(/\s/g, "")}`} className="card flex items-center gap-3 p-4 transition hover:-translate-y-1 hover:shadow-lg">
                <span className="grid size-10 place-items-center rounded-full bg-ivory text-gold"><Phone size={16} /></span>
                <span><small className="block text-mute">{c.label}</small><b className="whitespace-nowrap">{c.phone}</b></span>
              </a>
            ))}
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
