import { AnimatePresence, motion } from "motion/react";
import { Check, Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { fmtDate, fmtTime } from "@/lib/format";
import { statusLabel } from "@/lib/rules";
import type { GuestView, RsvpPayload, SiteConfig } from "@/lib/types";

interface Props {
  guest: GuestView;
  cfg: SiteConfig;
  onSubmit: (p: RsvpPayload) => Promise<void>;
  /** Mode administrateur : ignore l'échéance */
  admin?: boolean;
  onCancel?: () => void;
}

const fromGuest = (g: GuestView): RsvpPayload => ({
  decline: g.status === "declined",
  selections: { ...g.rsvp.selections },
  companions: g.rsvp.companions,
  dietary: g.rsvp.dietary,
  message: g.rsvp.message,
});

/** Parcours RSVP en 4 étapes : accueil → événements → participants → récapitulatif. */
export default function RsvpWizard({ guest, cfg, onSubmit, admin, onCancel }: Props) {
  const [step, setStep] = useState(admin ? 2 : 1);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState<RsvpPayload>(() => fromGuest(guest));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = guest.locked && !admin;
  const chosen = useMemo(() => guest.events.filter((e) => (p.selections[e.id] ?? 0) > 0), [guest.events, p.selections]);
  const deadline = `${fmtDate(cfg.rsvpDeadline, { day: "numeric", month: "long", year: "numeric" })} à ${fmtTime(cfg.rsvpDeadline)} (${cfg.tzLabel})`;

  const go = (n: number) => {
    setErr("");
    if (n === 3 && step === 2) {
      if (p.decline && chosen.length) return setErr("Décochez les événements ou l'option « Je ne pourrai pas venir ».");
      if (!p.decline && !chosen.length) return setErr("Choisissez au moins un événement, ou déclinez l'invitation.");
    }
    setDir(n > step ? 1 : -1); setStep(n);
  };
  const toggle = (id: string) => setP((s) => ({ ...s, decline: false, selections: { ...s.selections, [id]: s.selections[id] ? 0 : Math.min(guest.seats, guest.type === "family" ? guest.seats : 1) } }));
  const setN = (id: string, n: number) => setP((s) => ({ ...s, selections: { ...s.selections, [id]: Math.max(1, Math.min(guest.seats, n)) } }));
  const submit = async () => {
    setBusy(true); setErr("");
    try { await onSubmit({ ...p, selections: p.decline ? {} : Object.fromEntries(chosen.map((e) => [e.id, p.selections[e.id]])) }); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  const Bar = () => (
    <div className="mb-7 flex gap-1.5" aria-label={`Étape ${step} sur 4`}>
      {[1, 2, 3, 4].map((i) => <span key={i} className="h-1 flex-1 overflow-hidden rounded bg-line"><motion.span className="block h-full bg-gold" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} /></span>)}
    </div>
  );

  return (
    <div>
      <Bar />
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ x: dir * 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: dir * -50, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          {step === 1 && (
            <div>
              <h2 className="font-serif text-4xl font-semibold italic">Votre réponse</h2>
              <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white px-4 text-[15px]">
                {[["Invitation", guest.type === "family" ? "Familiale / groupe" : "Individuelle"], ["Places autorisées", String(guest.seats)],
                  ["Événements", guest.events.map((e) => e.name).join(", ")], ["Modifiable jusqu'au", deadline]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-mute">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>))}
                <div className="flex justify-between gap-4 py-3"><dt className="text-mute">Réponse actuelle</dt><dd><span className={`pill-${guest.status}`}>{statusLabel[guest.status]}</span></dd></div>
              </dl>
              {locked && <p className="mt-4 rounded-xl bg-[#f4e1e1] p-3 text-sm text-bad">La date limite est passée : votre réponse ne peut plus être modifiée. Contactez les mariés si besoin.</p>}
              <button className="btn-gold mt-6" disabled={locked} onClick={() => go(2)}>{guest.status === "pending" ? "Répondre maintenant" : "Modifier ma réponse"}</button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="font-serif text-4xl font-semibold italic">Vos événements</h2>
              <p className="mt-1 text-mute">Cochez ceux auxquels vous participerez. Rien n'est coché d'avance.</p>
              <div className="mt-5 space-y-3">
                {guest.events.map((e) => {
                  const on = (p.selections[e.id] ?? 0) > 0;
                  return (
                    <motion.button key={e.id} type="button" onClick={() => toggle(e.id)} whileTap={{ scale: 0.98 }} aria-pressed={on}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-3 text-left transition ${on ? "border-gold bg-gold/10" : "border-line bg-white"}`}>
                      <img src={e.image} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                      <span className="flex-1"><b className="block">{e.name}</b><small className="text-mute">{fmtDate(e.date, { weekday: "long", day: "numeric", month: "long" })} · {e.start} · {e.venue}</small></span>
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 transition ${on ? "border-gold bg-gold text-white" : "border-line"}`}>{on && <Check size={16} />}</span>
                    </motion.button>
                  );
                })}
                <button type="button" onClick={() => setP((s) => ({ ...s, decline: !s.decline, selections: {} }))} aria-pressed={p.decline}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${p.decline ? "border-bad bg-[#f4e1e1]" : "border-dashed border-line bg-ivory"}`}>
                  <span className="flex-1"><b className="block">Je ne pourrai pas venir</b><small className="text-mute">Décliner l'ensemble de l'invitation</small></span>
                  <span className={`grid size-7 place-items-center rounded-full border-2 ${p.decline ? "border-bad bg-bad text-white" : "border-line"}`}>{p.decline && <Check size={16} />}</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-serif text-4xl font-semibold italic">{p.decline ? "Un petit mot ?" : "Participants"}</h2>
              {!p.decline && chosen.map((e) => (
                <div key={e.id} className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4">
                  <span><b>{e.name}</b><small className="block text-mute">Maximum {guest.seats} personne{guest.seats > 1 ? "s" : ""}</small></span>
                  <span className="flex items-center gap-3">
                    <button type="button" className="grid size-11 place-items-center rounded-full border border-line" onClick={() => setN(e.id, p.selections[e.id] - 1)} aria-label="Moins"><Minus size={16} /></button>
                    <b className="w-6 text-center text-xl tabular-nums" aria-live="polite">{p.selections[e.id]}</b>
                    <button type="button" className="grid size-11 place-items-center rounded-full border border-line" onClick={() => setN(e.id, p.selections[e.id] + 1)} aria-label="Plus"><Plus size={16} /></button>
                  </span>
                </div>
              ))}
              {!p.decline && cfg.askCompanionNames && guest.seats > 1 && (
                <div className="mt-5"><label className="label" htmlFor="comp">Noms des accompagnants</label><input id="comp" className="input" value={p.companions} onChange={(e) => setP({ ...p, companions: e.target.value })} placeholder="ex. Awa, Moussa" /></div>
              )}
              {!p.decline && (
                <div className="mt-5"><label className="label" htmlFor="diet">Contraintes alimentaires (facultatif)</label><input id="diet" className="input" value={p.dietary} onChange={(e) => setP({ ...p, dietary: e.target.value })} placeholder="ex. végétarien, sans arachide" /></div>
              )}
              <div className="mt-5"><label className="label" htmlFor="msg">Message aux mariés (facultatif)</label><textarea id="msg" rows={3} className="input" value={p.message} onChange={(e) => setP({ ...p, message: e.target.value })} /></div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-serif text-4xl font-semibold italic">Récapitulatif</h2>
              <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white px-4 text-[15px]">
                {p.decline ? <div className="flex justify-between py-3"><dt className="text-mute">Réponse</dt><dd className="font-semibold">Je décline l'invitation</dd></div>
                  : chosen.map((e) => <div key={e.id} className="flex justify-between py-3"><dt className="text-mute">{e.name}</dt><dd className="font-semibold">{p.selections[e.id]} pers.</dd></div>)}
                {!p.decline && p.companions && <div className="flex justify-between gap-4 py-3"><dt className="text-mute">Accompagnants</dt><dd className="text-right font-semibold">{p.companions}</dd></div>}
                {!p.decline && p.dietary && <div className="flex justify-between gap-4 py-3"><dt className="text-mute">Alimentation</dt><dd className="text-right font-semibold">{p.dietary}</dd></div>}
                {p.message && <div className="flex justify-between gap-4 py-3"><dt className="text-mute">Message</dt><dd className="text-right font-semibold">{p.message}</dd></div>}
              </dl>
              {!admin && <p className="mt-3 text-sm text-mute">Vous pourrez modifier votre réponse jusqu'au {deadline}.</p>}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {err && <p className="mt-4 text-sm font-semibold text-bad" role="alert">{err}</p>}
      {step > 1 && (
        <div className="mt-7 flex flex-wrap justify-between gap-3">
          <button className="btn-ghost" onClick={() => (step === 2 && admin ? onCancel?.() : go(step - 1))}>{step === 2 && admin ? "Annuler" : "Retour"}</button>
          {step < 4 ? <button className="btn-gold" onClick={() => go(step + 1)}>Continuer</button>
            : <button className="btn-gold" disabled={busy} onClick={submit}>{busy ? "Enregistrement…" : admin ? "Enregistrer (administrateur)" : "Confirmer ma réponse"}</button>}
        </div>
      )}
    </div>
  );
}
