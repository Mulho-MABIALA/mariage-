import { useState } from "react";
import { Link } from "react-router";
import { useStore } from "@/lib/store";
import { statusLabel } from "@/lib/rules";
import { fmtDateTime } from "@/lib/format";
import type { RsvpStatus } from "@/lib/types";
import { PageHead, useAdmin } from "../ctx";

export default function Responses() {
  const { invs } = useAdmin();
  const events = useStore((s) => s.data!.events);
  const [f, setF] = useState<"all" | RsvpStatus>("all");
  const live = invs.filter((i) => !i.archived);
  const list = live.filter((i) => f === "all" || i.status === f).sort((a, b) => (b.rsvp.updatedAt ?? "").localeCompare(a.rsvp.updatedAt ?? ""));
  const tabs: ["all" | RsvpStatus, string][] = [["all", "Toutes"], ["pending", "En attente"], ["confirmed", "Confirmées"], ["declined", "Refusées"]];
  return (
    <div>
      <PageHead title="Réponses RSVP" sub="Les modifications se font depuis la fiche de l'invité (Invités → Modifier la réponse)." />
      <div className="mb-4 flex flex-wrap gap-2">{tabs.map(([k, l]) => (
        <button key={k} onClick={() => setF(k)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${f === k ? "border-night bg-night text-ivory" : "border-line bg-white"}`}>
          {l} ({k === "all" ? live.length : live.filter((i) => i.status === k).length})</button>))}</div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-ivory text-left text-xs uppercase tracking-wider text-mute"><tr>
            <th className="p-3">Invité</th><th className="p-3">Statut</th>{events.map((e) => <th key={e.id} className="p-3 text-right">{e.name}</th>)}<th className="p-3">Accompagnants · alimentation</th><th className="p-3">Message</th><th className="p-3">Mis à jour</th></tr></thead>
          <tbody className="divide-y divide-line">{list.map((i) => (
            <tr key={i.id}>
              <td className="p-3"><b>{i.name}</b><span className="block text-xs text-mute">{i.seats} place(s){i.tableNumber && ` · table ${i.tableNumber}`}</span></td>
              <td className="p-3"><span className={`pill-${i.status}`}>{statusLabel[i.status]}</span></td>
              {events.map((e) => <td key={e.id} className="p-3 text-right tabular-nums">{!i.eligibleEventIds.includes(e.id) ? <span className="text-line">—</span> : i.rsvp.selections[e.id] ?? (i.status === "pending" ? "?" : 0)}</td>)}
              <td className="p-3 text-xs">{i.rsvp.companions}{i.rsvp.dietary && <span className="block text-warn">{i.rsvp.dietary}</span>}</td>
              <td className="max-w-[220px] p-3 text-xs italic">{i.rsvp.message}</td>
              <td className="whitespace-nowrap p-3 text-xs text-mute">{i.rsvp.updatedAt ? fmtDateTime(i.rsvp.updatedAt) : "—"}</td>
            </tr>))}
            {!list.length && <tr><td colSpan={9} className="p-6 text-center text-mute">Aucune réponse dans cette catégorie.</td></tr>}
          </tbody>
          <tfoot className="bg-ivory font-semibold"><tr><td className="p-3" colSpan={2}>Total confirmés</td>
            {events.map((e) => <td key={e.id} className="p-3 text-right tabular-nums">{live.filter((i) => i.status === "confirmed").reduce((a, i) => a + (i.rsvp.selections[e.id] ?? 0), 0)}</td>)}<td colSpan={3} /></tr></tfoot>
        </table>
      </div>
      <p className="mt-3 text-xs text-mute">« ? » : invité éligible n'ayant pas encore répondu. « — » : événement non prévu dans l'invitation. <Link to="/admin/communications" className="lnk">Relancer les invités en attente</Link></p>
    </div>
  );
}
