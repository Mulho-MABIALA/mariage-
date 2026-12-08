import { Download, FileSpreadsheet } from "lucide-react";
import { useStore } from "@/lib/store";
import { statusLabel } from "@/lib/rules";
import { fmtDateTime } from "@/lib/format";
import { PageHead, useAdmin } from "../ctx";

type Sheet = { name: string; rows: (string | number)[][] };

function download(blob: Blob, name: string) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const csv = (rows: (string | number)[][]) => "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");

export default function Exports() {
  const { invs, gifts, history, audit } = useAdmin();
  const events = useStore((s) => s.data!.events);
  const live = invs.filter((i) => !i.archived);
  const sheets: Sheet[] = [
    { name: "Invités", rows: [["Nom", "Type", "Catégorie", "E-mail", "Téléphone", "Table", "Places", "Statut", ...events.map((e) => e.name), "Accompagnants", "Alimentation", "Message", "Mis à jour"],
      ...live.map((i) => [i.name, i.type === "family" ? "Familiale" : "Individuelle", i.category, i.email, i.phone, i.tableNumber, i.seats, statusLabel[i.status], ...events.map((e) => i.rsvp.selections[e.id] ?? 0), i.rsvp.companions, i.rsvp.dietary, i.rsvp.message, i.rsvp.updatedAt ? fmtDateTime(i.rsvp.updatedAt) : ""])] },
    ...events.map((e) => ({ name: e.name.slice(0, 28), rows: [["Invité", "Table", "Personnes", "Accompagnants", "Alimentation"], ...live.filter((i) => i.status === "confirmed" && i.rsvp.selections[e.id]).map((i) => [i.name, i.tableNumber, i.rsvp.selections[e.id], i.rsvp.companions, i.rsvp.dietary])] })),
    { name: "Cadeaux", rows: [["Cadeau", "Statut", "Réservé par", "Date", "Boutique", "Ville"], ...gifts.map((g) => [g.name, g.status, g.reservedBy?.name ?? "", g.reservedAt ? fmtDateTime(g.reservedAt) : "", g.shopName, g.city])] },
    { name: "Historique RSVP", rows: [["Date", "Invité", "Origine", "Avant", "Après"], ...history.map((h) => [fmtDateTime(h.at), h.invitationName, h.origin, h.before, h.after])] },
  ];
  const xlsx = async () => {
    const { default: ExcelJS } = await import("exceljs");
    const wb = new ExcelJS.Workbook();
    for (const s of sheets) {
      const ws = wb.addWorksheet(s.name.replace(/[\\/?*[\]:]/g, ""));
      s.rows.forEach((r) => ws.addRow(r));
      ws.getRow(1).font = { bold: true }; ws.views = [{ state: "frozen", ySplit: 1 }];
      ws.columns.forEach((c) => (c.width = 20));
    }
    download(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "mariage-virna.xlsx");
  };
  return (
    <div>
      <PageHead title="Exports & historique" sub="Fichiers ouvrables dans Excel, Google Sheets ou Numbers.">
        <button className="btn-gold btn-sm" onClick={xlsx}><FileSpreadsheet size={14} />Tout exporter (Excel)</button>
      </PageHead>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sheets.map((s) => (
          <button key={s.name} className="card flex items-center justify-between gap-3 p-4 text-left transition hover:shadow-lg" onClick={() => download(new Blob([csv(s.rows)], { type: "text/csv;charset=utf-8" }), `${s.name.toLowerCase().replace(/\W+/g, "-")}.csv`)}>
            <span><b>{s.name}</b><span className="block text-xs text-mute">{s.rows.length - 1} ligne(s) · CSV</span></span><Download size={18} className="text-gold" />
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-10 font-serif text-2xl font-semibold italic">Historique des réponses</h2>
      <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
        <thead className="bg-ivory text-left text-xs uppercase tracking-wider text-mute"><tr><th className="p-3">Date</th><th className="p-3">Invité</th><th className="p-3">Origine</th><th className="p-3">Avant</th><th className="p-3">Après</th></tr></thead>
        <tbody className="divide-y divide-line">{history.map((h) => <tr key={h.id}><td className="whitespace-nowrap p-3">{fmtDateTime(h.at)}</td><td className="p-3">{h.invitationName}</td><td className="p-3">{h.origin}</td><td className="p-3 text-mute">{h.before}</td><td className="p-3">{h.after}</td></tr>)}</tbody>
      </table></div>
      <h2 className="mb-3 mt-10 font-serif text-2xl font-semibold italic">Journal des opérations</h2>
      <div className="card max-h-96 overflow-auto"><ul className="divide-y divide-line text-sm">{audit.map((a) => <li key={a.id} className="flex flex-wrap gap-x-3 p-3"><span className="whitespace-nowrap text-mute">{fmtDateTime(a.at)}</span><b>{a.action}</b><span>{a.detail}</span><span className="text-mute">par {a.actor}</span></li>)}
        {!audit.length && <li className="p-3 text-mute">Aucune opération enregistrée.</li>}</ul></div>
    </div>
  );
}
