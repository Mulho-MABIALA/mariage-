import { motion } from "motion/react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { computeStats } from "@/lib/stats";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useCountdown } from "@/hooks/useCountdown";
import { useAdmin, PageHead } from "../ctx";

function Num({ n }: { n: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 900); setV(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [n]);
  return <>{v}</>;
}

export default function Overview() {
  const { invs, history, gifts } = useAdmin();
  const data = useStore((s) => s.data)!;
  const s = computeStats(invs, data.events);
  const cd = useCountdown(data.config.weddingDate, data.config.timezone);
  const kpis: [number, string, string][] = [
    [s.invitations, "Invitations créées", ""], [s.invitedPeople, "Personnes invitées", ""], [s.pending, "En attente", "text-warn"],
    [s.confirmed, "Invitations confirmées", "text-ok"], [s.declined, "Refusées", "text-bad"], [s.uniqueConfirmed, "Personnes uniques confirmées", "text-gold"],
  ];
  const pie = [{ name: "Confirmé", value: s.confirmed, c: "#3f7a52" }, { name: "En attente", value: s.pending, c: "#d9c19a" }, { name: "Refusé", value: s.declined, c: "#9b3b3b" }];
  const giftStats = { a: gifts.filter((g) => g.status === "available").length, r: gifts.filter((g) => g.status === "reserved").length, o: gifts.filter((g) => g.status === "given").length };

  return (
    <div>
      <PageHead title="Vue d'ensemble" sub={`${fmtDate(data.config.weddingDate)} · ${cd.done ? "le grand jour est passé" : `J-${cd.days}`}`}>
        <Link to="/admin/invites" className="btn-gold btn-sm">+ Nouvelle invitation</Link>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([n, l, c], i) => (
          <motion.div key={l} className="card p-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <p className={`font-serif text-5xl font-semibold leading-none ${c}`}><Num n={n} /></p>
            <p className="mt-2 text-[13px] text-mute">{l}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-semibold">Réponses</h2>
          <div className="h-56">
            <ResponsiveContainer><PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">{pie.map((p) => <Cell key={p.name} fill={p.c} />)}</Pie>
              <Tooltip />
            </PieChart></ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs">{pie.map((p) => <span key={p.name} className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: p.c }} />{p.name} ({p.value})</span>)}</div>
        </div>
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Participants confirmés par événement</h2>
          <div className="h-64">
            <ResponsiveContainer><BarChart data={s.perEvent.map((p) => ({ name: p.event.name, Confirmés: p.people, "Places invitées": p.invitedSeats }))} margin={{ top: 16, right: 8, left: -18 }}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip cursor={{ fill: "#f3eee7" }} />
              <Bar dataKey="Places invitées" fill="#e9dcc6" radius={[6, 6, 0, 0]} /><Bar dataKey="Confirmés" fill="#b8955f" radius={[6, 6, 0, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-serif text-2xl font-semibold italic">Participation par événement</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {s.perEvent.map(({ event: e, people, invitations, invitedSeats, pending, declinedOrSkipped }) => (
          <div key={e.id} className="card p-5">
            <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{e.name}</h3><p className="text-xs text-mute">{fmtDate(e.date, { day: "numeric", month: "short" })} · {e.start} · {e.venue}</p></div>
              <p className="font-serif text-4xl font-semibold leading-none">{people}</p></div>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-[#eee4d6]"><motion.div className="h-full bg-gold" initial={{ width: 0 }} animate={{ width: `${invitedSeats ? (people / invitedSeats) * 100 : 0}%` }} transition={{ duration: 1 }} /></div>
            <p className="text-xs text-mute">{people} confirmé(s) sur {invitedSeats} places · {pending} invitation(s) en attente · {declinedOrSkipped} absente(s)</p>
            <ul className="mt-3 space-y-1 text-sm">{invitations.map((i) => <li key={i.id} className="flex justify-between gap-2"><span>{i.name}</span><b className="tabular-nums">{i.rsvp.selections[e.id]}</b></li>)}
              {!invitations.length && <li className="text-mute">Aucune confirmation pour l'instant.</li>}</ul>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Dernières réponses</h2><Link to="/admin/exports" className="lnk">Historique</Link></div>
          <ul className="mt-3 divide-y divide-line text-sm">{history.slice(0, 6).map((h) => (
            <li key={h.id} className="py-2.5"><b>{h.invitationName}</b> <span className="text-mute">· {fmtDateTime(h.at)} · {h.origin}</span><br /><span>{h.after}</span></li>))}
            {!history.length && <li className="py-2 text-mute">Aucune réponse pour l'instant.</li>}</ul>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Cadeaux</h2><Link to="/admin/cadeaux" className="lnk">Gérer</Link></div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[["Disponibles", giftStats.a, "text-ok"], ["Réservés", giftStats.r, "text-warn"], ["Offerts", giftStats.o, ""]].map(([l, n, c]) => (
              <div key={l as string} className="rounded-xl bg-ivory p-4"><p className={`font-serif text-4xl font-semibold ${c}`}>{n}</p><p className="text-xs text-mute">{l}</p></div>))}
          </div>
          <h3 className="mt-5 text-sm font-semibold">Confirmés par catégorie</h3>
          <div className="h-36"><ResponsiveContainer><BarChart data={s.byCategory} layout="vertical" margin={{ left: 10 }}>
            <XAxis type="number" hide allowDecimals={false} /><YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={70} /><Tooltip />
            <Bar dataKey="confirmed" name="Personnes confirmées" fill="#b8955f" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
      </div>
    </div>
  );
}
