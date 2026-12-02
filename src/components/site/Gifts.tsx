import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, Gift as GiftIcon, MapPin } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { hearts } from "@/lib/fireworks";
import { useStore } from "@/lib/store";
import type { Gift, GiftStatus } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import { SplitTitle } from "./Reveal";

const LABEL: Record<GiftStatus, string> = { available: "Disponible", reserved: "Réservé", given: "Offert" };
const TONE: Record<GiftStatus, string> = { available: "bg-white text-ok", reserved: "bg-white text-warn", given: "bg-night text-ivory" };

export function useGiftActions() {
  const { guestToken, refreshGuest, load, toast } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (id: string, fn: () => Promise<void>, ok: string, fx = false) => {
    setBusy(id);
    try { await fn(); toast(ok); if (fx) hearts(); }
    catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(null); await Promise.all([load(), refreshGuest()]); }
  };
  return {
    busy,
    reserve: (id: string) => guestToken ? run(id, () => api.reserveGift(guestToken, id), "Cadeau réservé, merci infiniment !", true) : undefined,
    cancel: (id: string) => guestToken && run(id, () => api.cancelGift(guestToken, id), "Réservation annulée"),
  };
}

export function GiftCard({ g, onOpen, onInvite }: { g: Gift; onOpen: () => void; onInvite: () => void }) {
  const guest = useStore((s) => s.guest);
  const { busy, reserve, cancel } = useGiftActions();
  const mine = guest?.myGiftIds.includes(g.id);
  return (
    <motion.article layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.5 }}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition-shadow hover:shadow-2xl">
      <button onClick={onOpen} className="relative aspect-[4/3] overflow-hidden" aria-label={`Détails : ${g.name}`}>
        <img src={g.image} alt={g.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow ${mine ? "bg-gold text-white" : TONE[g.status]}`}>{mine ? "Réservé par vous" : LABEL[g.status]}</span>
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h3 className="font-serif text-[26px] font-semibold italic leading-tight">{g.name}</h3>
        <p className="text-sm text-mute">{g.description}</p>
        {g.shopName && <p className="flex items-center gap-1.5 text-[13px]"><MapPin size={14} className="text-gold" />{g.shopName}{g.city && ` · ${g.city}`}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <button onClick={onOpen} className="lnk">Détails</button>
          {g.status === "available" && (guest
            ? <button className="btn-gold btn-sm" disabled={busy === g.id} onClick={() => reserve(g.id)}>{busy === g.id ? "…" : "Réserver"}</button>
            : <button className="btn-ghost btn-sm" onClick={onInvite}>Réserver</button>)}
          {mine && <button className="btn-ghost btn-sm" disabled={busy === g.id} onClick={() => cancel(g.id)}>Annuler</button>}
        </div>
      </div>
    </motion.article>
  );
}

export default function Gifts({ gifts, onInvite }: { gifts: Gift[]; onInvite: () => void }) {
  const guest = useStore((s) => s.guest);
  const [f, setF] = useState<"all" | GiftStatus>("all");
  const [open, setOpen] = useState<Gift | null>(null);
  const { busy, reserve } = useGiftActions();
  const list = gifts.filter((g) => f === "all" || g.status === f);
  const tabs: ["all" | GiftStatus, string][] = [["all", "Tous"], ["available", "Disponibles"], ["reserved", "Réservés"], ["given", "Offerts"]];
  const current = open && gifts.find((g) => g.id === open.id);

  return (
    <section id="cadeaux" className="band bg-paper">
      <div className="wrap">
        <p className="script text-4xl text-gold">Avec amour</p>
        <SplitTitle className="h-title">Liste de<br />cadeaux</SplitTitle>
        <p className="lead mt-5">Votre présence est notre plus beau cadeau. Pour ceux qui le souhaitent, voici quelques idées. Chaque cadeau ne peut être réservé que par une seule personne, et son identité reste confidentielle.</p>
        <div className="my-8 flex items-start gap-3 rounded-2xl bg-[#efe6d8] p-4 text-sm">
          <GiftIcon className="mt-0.5 shrink-0 text-gold" size={18} />
          {guest ? <p>Connecté(e) en tant que <b>{guest.name}</b> : vous pouvez réserver un cadeau disponible.</p>
            : <p>La liste est consultable par tous. Pour <b>réserver</b>, ouvrez d'abord votre invitation personnelle. <button className="lnk ml-1" onClick={onInvite}>Ouvrir mon invitation</button></p>}
        </div>
        <div className="mb-8 flex flex-wrap gap-2" role="tablist">
          {tabs.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)} className={`relative min-h-10 rounded-full border px-4 text-sm font-semibold transition ${f === k ? "border-night text-ivory" : "border-line bg-white"}`}>
              {f === k && <motion.span layoutId="gtab" className="absolute inset-0 rounded-full bg-night" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              <span className="relative">{l} ({k === "all" ? gifts.length : gifts.filter((g) => g.status === k).length})</span>
            </button>
          ))}
        </div>
        <motion.div layout className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
          <AnimatePresence mode="popLayout">
            {list.map((g) => <GiftCard key={g.id} g={g} onOpen={() => setOpen(g)} onInvite={onInvite} />)}
          </AnimatePresence>
        </motion.div>
        {!list.length && <p className="lead">Aucun cadeau dans cette catégorie.</p>}
      </div>
      <Modal open={!!current} onClose={() => setOpen(null)} label="Détail du cadeau">
        {current && (
          <div>
            <img src={current.image} alt={current.name} className="mb-5 aspect-video w-full rounded-2xl object-cover" />
            <h3 className="font-serif text-4xl font-semibold italic">{current.name}</h3>
            <p className="mt-2 text-mute">{current.description}</p>
            <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white px-4 text-[15px]">
              {[["Statut", LABEL[current.status]], ["Quantité souhaitée", String(current.quantity)], ["Boutique", current.shopName || "Non précisée"],
                ...(current.shopAddress ? [["Adresse", `${current.shopAddress}, ${current.city} (${current.country})`]] : [])].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-mute">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              {current.mapsUrl && <a className="btn-ghost" href={current.mapsUrl} target="_blank" rel="noopener"><MapPin size={16} />Voir sur Maps</a>}
              {current.shopUrl && <a className="btn-ghost" href={current.shopUrl} target="_blank" rel="noopener"><ExternalLink size={16} />Site de la boutique</a>}
              {current.status === "available" && (guest
                ? <button className="btn-gold" disabled={busy === current.id} onClick={() => reserve(current.id)}>Réserver ce cadeau</button>
                : <button className="btn-gold" onClick={() => { setOpen(null); onInvite(); }}>Ouvrir mon invitation pour réserver</button>)}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
