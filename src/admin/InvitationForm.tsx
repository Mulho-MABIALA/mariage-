import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Category, Invitation, InvitationType } from "@/lib/types";
import { Field } from "./ctx";

export type InvDraft = Pick<Invitation, "name" | "email" | "phone" | "type" | "seats" | "eligibleEventIds" | "category" | "notes" | "tableNumber"> & { id?: string };
export const emptyDraft = (events: string[]): InvDraft => ({ name: "", email: "", phone: "", type: "individual", seats: 1, eligibleEventIds: events, category: "famille", notes: "", tableNumber: "" });

export default function InvitationForm({ initial, onSave, onCancel, existing }: { initial: InvDraft; onSave: (d: InvDraft) => Promise<void>; onCancel: () => void; existing?: Invitation }) {
  const events = useStore((s) => s.data!.events);
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof InvDraft>(k: K, v: InvDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  // incohérences avec une réponse déjà enregistrée
  const warn: string[] = [];
  if (existing?.status === "confirmed") {
    const sel = existing.rsvp.selections;
    Object.entries(sel).forEach(([id, n]) => {
      if (!d.eligibleEventIds.includes(id)) warn.push(`L'invité a confirmé « ${events.find((e) => e.id === id)?.name} » que vous retirez.`);
      if (n > d.seats) warn.push(`${n} personnes confirmées pour « ${events.find((e) => e.id === id)?.name} » mais seulement ${d.seats} places.`);
    });
  }
  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (!d.eligibleEventIds.length) return; setBusy(true); await onSave(d); setBusy(false); }} className="space-y-4">
      <h2 className="font-serif text-3xl font-semibold italic">{d.id ? "Modifier l'invitation" : "Nouvelle invitation"}</h2>
      <div className="flex gap-2">
        {(["individual", "family"] as InvitationType[]).map((t) => (
          <button type="button" key={t} onClick={() => set("type", t)} className={`flex-1 rounded-xl border p-3 text-left text-sm ${d.type === t ? "border-gold bg-gold/10" : "border-line bg-white"}`}>
            <b>{t === "individual" ? "Individuelle" : "Familiale / groupe"}</b><span className="block text-xs text-mute">{t === "individual" ? "Une personne, éventuellement +1" : "Un responsable confirme pour le foyer"}</span>
          </button>))}
      </div>
      <Field label={d.type === "family" ? "Nom du foyer ou du responsable" : "Nom et prénom"}><input className="input" required value={d.name} onChange={(e) => set("name", e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="E-mail"><input className="input" type="email" value={d.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Téléphone / WhatsApp" hint="Format international, ex. +221 77…"><input className="input" inputMode="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Places autorisées" hint="Invité principal inclus"><input className="input" type="number" min={1} max={50} value={d.seats} onChange={(e) => set("seats", Math.max(1, +e.target.value || 1))} /></Field>
        <Field label="Numéro de table" hint="Facultatif · ex. 12 ou « Table d'honneur ». Visible par l'invité sur son invitation."><input className="input" value={d.tableNumber} onChange={(e) => set("tableNumber", e.target.value)} placeholder="Non attribuée" maxLength={40} /></Field>
        <Field label="Catégorie"><select className="input" value={d.category} onChange={(e) => set("category", e.target.value as Category)}>{["famille", "amis", "collègues", "autre"].map((c) => <option key={c}>{c}</option>)}</select></Field>
      </div>
      <div>
        <span className="label">Événements éligibles</span>
        <div className="flex flex-wrap gap-2">{events.map((e) => {
          const on = d.eligibleEventIds.includes(e.id);
          return <button type="button" key={e.id} onClick={() => set("eligibleEventIds", on ? d.eligibleEventIds.filter((x) => x !== e.id) : [...d.eligibleEventIds, e.id])}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${on ? "border-gold bg-gold text-white" : "border-line bg-white"}`}>{e.name}</button>;
        })}</div>
        {!d.eligibleEventIds.length && <p className="mt-1 text-xs text-bad">Choisissez au moins un événement.</p>}
      </div>
      <Field label="Notes internes (jamais visibles par l'invité)"><textarea className="input" rows={2} value={d.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      {warn.length > 0 && <div className="rounded-xl bg-[#f1e7d6] p-3 text-sm text-warn"><b>Attention — réponse déjà enregistrée :</b><ul className="mt-1 list-disc pl-5">{warn.map((w) => <li key={w}>{w}</li>)}</ul><p className="mt-1">La réponse n'est pas supprimée : corrigez-la ensuite via « Modifier la réponse ».</p></div>}
      <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={onCancel}>Annuler</button><button className="btn-gold" disabled={busy}>{d.id ? "Enregistrer" : "Créer et générer le lien"}</button></div>
    </form>
  );
}
