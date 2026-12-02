import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { fmtDate, uid, waLink } from "@/lib/format";
import { updateMessage } from "@/lib/messages";
import { useStore } from "@/lib/store";
import type { EventItem, Invitation } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import { canWrite, Field, ImageInput, PageHead, useAdmin } from "../ctx";

const blank = (order: number): EventItem => ({ id: uid("evt-"), name: "", description: "", date: "", start: "", end: "", venue: "", address: "", city: "", country: "", dressCode: "", mapsUrl: "", image: "", info: "", addressGuestsOnly: false, order });

export default function EventsAdmin() {
  const { act, ask, invs, session } = useAdmin();
  const { data } = useStore();
  const events = data!.events;
  const [edit, setEdit] = useState<EventItem | null>(null);
  const [notify, setNotify] = useState<{ ev: EventItem; list: Invitation[] } | null>(null);
  const set = <K extends keyof EventItem>(k: K, v: EventItem[K]) => setEdit((e) => e && { ...e, [k]: v });
  const save = async () => {
    if (!edit) return;
    const isNew = !events.some((e) => e.id === edit.id);
    const ok = await act(() => api.saveEvent(edit), "Événement enregistré : le site est à jour");
    if (ok) {
      const list = invs.filter((i) => !i.archived && i.status === "confirmed" && (i.rsvp.selections[edit.id] ?? 0) > 0);
      if (!isNew && list.length) setNotify({ ev: edit, list });
      setEdit(null);
    }
  };
  return (
    <div>
      <PageHead title="Événements" sub="Dot, mariage officiel, repas… Les modifications apparaissent immédiatement sur le site.">
        {canWrite(session) && <button className="btn-gold btn-sm" onClick={() => setEdit(blank(events.length + 1))}><Plus size={14} />Ajouter</button>}
      </PageHead>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events.map((e) => (
          <div key={e.id} className="card overflow-hidden">
            {e.image && <img src={e.image} alt="" className="h-36 w-full object-cover" />}
            <div className="p-5">
              <h2 className="font-serif text-2xl font-semibold italic">{e.name}</h2>
              <p className="text-sm text-mute">{fmtDate(e.date)} · {e.start}{e.end && `–${e.end}`}</p>
              <p className="mt-1 text-sm">{e.venue}, {e.address}, {e.city}</p>
              <p className="text-sm text-mute">Dress code : {e.dressCode}{e.addressGuestsOnly && " · adresse réservée aux invités"}</p>
              {canWrite(session) && <div className="mt-4 flex gap-2">
                <button className="btn-ghost btn-sm" onClick={() => setEdit({ ...e })}><Pencil size={14} />Modifier</button>
                <button className="btn-ghost btn-sm text-bad" onClick={async () => { if (await ask(`Supprimer l'événement « ${e.name} » ?`)) act(() => api.deleteEvent(e.id), "Événement supprimé"); }}><Trash2 size={14} /></button>
              </div>}
            </div>
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} wide label="Événement">
        {edit && (
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <h2 className="font-serif text-3xl font-semibold italic">{edit.name || "Nouvel événement"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom"><input className="input" required value={edit.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Date"><input className="input" type="date" required value={edit.date} onChange={(e) => set("date", e.target.value)} /></Field>
              <Field label="Heure de début"><input className="input" type="time" required value={edit.start} onChange={(e) => set("start", e.target.value)} /></Field>
              <Field label="Heure de fin (facultatif)"><input className="input" type="time" value={edit.end} onChange={(e) => set("end", e.target.value)} /></Field>
              <Field label="Lieu"><input className="input" value={edit.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
              <Field label="Adresse"><input className="input" value={edit.address} onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="Ville"><input className="input" value={edit.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Pays"><input className="input" value={edit.country} onChange={(e) => set("country", e.target.value)} /></Field>
              <Field label="Dress code"><input className="input" value={edit.dressCode} onChange={(e) => set("dressCode", e.target.value)} /></Field>
              <Field label="Lien Google Maps"><input className="input" type="url" value={edit.mapsUrl} onChange={(e) => set("mapsUrl", e.target.value)} /></Field>
              <Field label="Ordre d'affichage"><input className="input" type="number" value={edit.order} onChange={(e) => set("order", +e.target.value)} /></Field>
            </div>
            <Field label="Description"><textarea className="input" rows={2} value={edit.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <Field label="Informations complémentaires"><input className="input" value={edit.info} onChange={(e) => set("info", e.target.value)} /></Field>
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-gold" checked={edit.addressGuestsOnly} onChange={(e) => set("addressGuestsOnly", e.target.checked)} />Adresse et itinéraire visibles uniquement par les invités de cet événement</label>
            <ImageInput value={edit.image} onChange={(v) => set("image", v)} />
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>Annuler</button><button className="btn-gold">Enregistrer</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!notify} onClose={() => setNotify(null)} label="Informer les invités">
        {notify && (
          <div>
            <h2 className="font-serif text-3xl font-semibold italic">Informer les invités ?</h2>
            <p className="mt-1 text-sm text-mute">{notify.list.length} invitation(s) ont confirmé « {notify.ev.name} ». Envoyez-leur la mise à jour :</p>
            <ul className="mt-4 divide-y divide-line">{notify.list.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{i.name}</span>
                {i.phone ? <a className="btn-ghost btn-sm" target="_blank" rel="noopener" href={waLink(i.phone, updateMessage(data!.config, i, notify.ev))} onClick={() => api.logSend(i.id, "whatsapp", `Mise à jour ${notify.ev.name}`)}>WhatsApp</a> : <span className="text-xs text-mute">pas de téléphone</span>}</li>))}</ul>
          </div>
        )}
      </Modal>
    </div>
  );
}
