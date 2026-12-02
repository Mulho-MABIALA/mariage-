import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, Undo2, XCircle } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { fmtDateTime, uid } from "@/lib/format";
import type { AdminGift, Gift } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import { canWrite, Field, ImageInput, PageHead, useAdmin } from "../ctx";

const LABEL = { available: "Disponible", reserved: "Réservé", given: "Offert" } as const;
const PILL = { available: "pill-confirmed", reserved: "pill-pending", given: "pill bg-night text-ivory" } as const;
const blank = (order: number): Gift => ({ id: uid("g-"), name: "", description: "", image: "", quantity: 1, shopName: "", shopAddress: "", city: "", country: "", mapsUrl: "", shopUrl: "", status: "available", order });

export default function GiftsAdmin() {
  const { gifts, act, ask, session } = useAdmin();
  const [edit, setEdit] = useState<Gift | null>(null);
  const w = canWrite(session);
  const set = <K extends keyof Gift>(k: K, v: Gift[K]) => setEdit((g) => g && { ...g, [k]: v });
  const move = (g: AdminGift, d: number) => {
    const i = gifts.findIndex((x) => x.id === g.id), j = i + d;
    if (j < 0 || j >= gifts.length) return;
    const other = gifts[j];
    act(async () => { await api.saveGift({ ...g, order: other.order }); await api.saveGift({ ...other, order: g.order }); });
  };
  return (
    <div>
      <PageHead title="Liste de cadeaux" sub="Le public voit seulement le statut ; l'identité du réservataire n'est visible qu'ici.">
        {w && <button className="btn-gold btn-sm" onClick={() => setEdit(blank(gifts.length + 1))}><Plus size={14} />Ajouter un cadeau</button>}
      </PageHead>
      <div className="space-y-3">
        {gifts.map((g, i) => (
          <div key={g.id} className="card flex flex-wrap items-center gap-4 p-3">
            <img src={g.image} alt="" className="size-20 rounded-xl object-cover" />
            <div className="min-w-[200px] flex-1">
              <div className="flex flex-wrap items-center gap-2"><b>{g.name}</b><span className={PILL[g.status]}>{LABEL[g.status]}</span></div>
              <p className="text-xs text-mute">{g.shopName || "Boutique non précisée"}{g.city && ` · ${g.city}`} · quantité {g.quantity}</p>
              {g.reservedBy && <p className="mt-1 text-sm">Réservé par <b>{g.reservedBy.name}</b>{g.reservedAt && <span className="text-mute"> · {fmtDateTime(g.reservedAt)}</span>}</p>}
            </div>
            {w && (
              <div className="flex flex-wrap gap-1.5">
                <button className="btn-ghost btn-sm !px-3" onClick={() => move(g, -1)} disabled={i === 0} aria-label="Monter"><ArrowUp size={14} /></button>
                <button className="btn-ghost btn-sm !px-3" onClick={() => move(g, 1)} disabled={i === gifts.length - 1} aria-label="Descendre"><ArrowDown size={14} /></button>
                {g.status !== "given"
                  ? <button className="btn-ghost btn-sm" onClick={() => act(() => api.setGiftGiven(g.id, true), "Marqué comme offert")}><Check size={14} />Offert</button>
                  : <button className="btn-ghost btn-sm" onClick={() => act(() => api.setGiftGiven(g.id, false), "Statut « offert » retiré")}><Undo2 size={14} />Retirer offert</button>}
                {g.reservedBy && <button className="btn-ghost btn-sm" onClick={async () => { if (await ask(`Annuler la réservation de ${g.reservedBy!.name} pour « ${g.name} » ?`)) act(() => api.adminCancelReservation(g.id), "Réservation annulée"); }}><XCircle size={14} />Annuler résa</button>}
                <button className="btn-ghost btn-sm" onClick={() => setEdit({ ...g })}><Pencil size={14} /></button>
                <button className="btn-ghost btn-sm text-bad" onClick={async () => { if (await ask(`Supprimer « ${g.name} » de la liste ?`)) act(() => api.deleteGift(g.id), "Cadeau supprimé"); }}><Trash2 size={14} /></button>
              </div>
            )}
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} wide label="Cadeau">
        {edit && (
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await act(() => api.saveGift(edit), "Cadeau enregistré")) setEdit(null); }}>
            <h2 className="font-serif text-3xl font-semibold italic">{edit.name || "Nouveau cadeau"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom du cadeau"><input className="input" required value={edit.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Quantité souhaitée"><input className="input" type="number" min={1} value={edit.quantity} onChange={(e) => set("quantity", Math.max(1, +e.target.value))} /></Field>
            </div>
            <Field label="Description"><textarea className="input" rows={2} value={edit.description} onChange={(e) => set("description", e.target.value)} /></Field>
            <p className="text-xs font-bold uppercase tracking-wider text-mute">Boutique (facultatif)</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom de la boutique"><input className="input" value={edit.shopName} onChange={(e) => set("shopName", e.target.value)} /></Field>
              <Field label="Adresse"><input className="input" value={edit.shopAddress} onChange={(e) => set("shopAddress", e.target.value)} /></Field>
              <Field label="Ville"><input className="input" value={edit.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Pays"><input className="input" value={edit.country} onChange={(e) => set("country", e.target.value)} /></Field>
              <Field label="Lien Google Maps"><input className="input" type="url" value={edit.mapsUrl} onChange={(e) => set("mapsUrl", e.target.value)} /></Field>
              <Field label="Site / page du produit"><input className="input" type="url" value={edit.shopUrl} onChange={(e) => set("shopUrl", e.target.value)} /></Field>
            </div>
            <ImageInput value={edit.image} onChange={(v) => set("image", v)} label="Photo du cadeau" />
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>Annuler</button><button className="btn-gold">Enregistrer</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
