import { AnimatePresence, motion } from "motion/react";
import { Camera, CalendarDays, ClipboardList, Download, Eye, Gift, Image, LayoutDashboard, LogOut, Menu, MessageCircle, Settings, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router";
import { api } from "@/lib/api";
import { DEMO_ADMIN } from "@/lib/localApi";
import type { AdminSession } from "@/lib/types";
import { AdminProvider } from "./ctx";
import Overview from "./pages/Overview";
import Guests from "./pages/Guests";
import Responses from "./pages/Responses";
import EventsAdmin from "./pages/EventsAdmin";
import GiftsAdmin from "./pages/GiftsAdmin";
import Content from "./pages/Content";
import Communications from "./pages/Communications";
import Exports from "./pages/Exports";
import SettingsPage from "./pages/SettingsPage";
import SharedPhotosAdmin from "./pages/SharedPhotosAdmin";

const NAV = [
  ["", "Vue d'ensemble", LayoutDashboard], ["invites", "Invités & invitations", Users], ["reponses", "Réponses RSVP", ClipboardList],
  ["evenements", "Événements", CalendarDays], ["cadeaux", "Cadeaux", Gift], ["contenu", "Contenu & galerie", Image], ["photos", "Photos à télécharger", Camera],
  ["communications", "Communications", MessageCircle], ["exports", "Exports & historique", Download], ["parametres", "Paramètres", Settings],
] as const;

function Login({ onIn }: { onIn: (s: AdminSession) => void }) {
  const [email, setEmail] = useState(api.mode === "demo" ? DEMO_ADMIN.email : "");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-night lg:block">
        <img src={`${import.meta.env.BASE_URL}images/hero.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 grid place-items-center"><p className="script text-8xl text-ivory">Espace mariés</p></div>
      </div>
      <div className="grid place-items-center bg-ivory p-6">
        <form className="w-full max-w-sm" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr("");
          try { onIn(await api.signIn(email, pw)); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
        }}>
          <p className="script text-5xl text-gold">Bienvenue</p>
          <h1 className="font-serif text-4xl font-semibold italic">Connexion</h1>
          <label className="label mt-6" htmlFor="em">E-mail</label>
          <input id="em" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          <label className="label mt-4" htmlFor="pw">Mot de passe</label>
          <input id="pw" className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
          {err && <p className="mt-3 text-sm text-bad" role="alert">{err}</p>}
          <button className="btn-gold mt-6 w-full" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
          {api.mode === "demo" && <p className="mt-4 rounded-xl bg-white p-3 text-sm text-mute">Mode démo · mot de passe : <b className="text-ink">{DEMO_ADMIN.password}</b></p>}
          {api.mode === "supabase" && <p className="mt-4 text-sm text-mute">Mot de passe oublié ? Réinitialisez-le depuis Supabase → Authentication, ou via le lien « Forgot password » du projet.</p>}
          <Link to="/" className="lnk mt-8 inline-block">← Retour au site</Link>
        </form>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState<AdminSession | null | undefined>(undefined);
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => { api.getSession().then(setSession); }, []);
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { document.title = "Espace mariés"; }, []);

  if (session === undefined) return <div className="min-h-svh bg-ivory" />;
  if (!session) return <Login onIn={setSession} />;

  const side = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <Link to="/" className="mb-6 px-3"><span className="script text-4xl text-gold2">Virna</span><span className="block text-xs text-ivory/50">Espace mariés · {api.mode === "demo" ? "démo" : "en ligne"}</span></Link>
      {NAV.map(([to, label, Icon]) => (
        <NavLink key={to} to={`/admin/${to}`} end={to === ""} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-ivory text-night" : "text-ivory/75 hover:bg-ivory/10 hover:text-ivory"}`}>
          <Icon size={18} />{label}
        </NavLink>
      ))}
      <div className="mt-auto space-y-1 border-t border-ivory/10 pt-4">
        <Link to="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-ivory/75 hover:bg-ivory/10"><Eye size={18} />Voir le site</Link>
        <button onClick={async () => { await api.signOut(); setSession(null); }} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-ivory/75 hover:bg-ivory/10"><LogOut size={18} />Déconnexion</button>
        <p className="px-3 pt-2 text-xs text-ivory/40">{session.email} · {session.role}</p>
      </div>
    </nav>
  );

  return (
    <AdminProvider session={session}>
      <div className="min-h-svh bg-[#f3eee7] lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-night lg:block">{side}</aside>
        <header className="sticky top-0 z-30 flex items-center justify-between bg-night px-4 py-3 text-ivory lg:hidden">
          <span className="script text-3xl text-gold2">Virna</span>
          <button onClick={() => setMenu(true)} className="grid size-11 place-items-center" aria-label="Menu"><Menu /></button>
        </header>
        <AnimatePresence>
          {menu && (
            <motion.aside className="fixed inset-0 z-50 bg-night lg:hidden" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 28, stiffness: 260 }}>
              <button onClick={() => setMenu(false)} className="absolute right-3 top-3 grid size-11 place-items-center text-ivory" aria-label="Fermer"><X /></button>
              {side}
            </motion.aside>
          )}
        </AnimatePresence>
        <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-8">
          <AnimatePresence mode="wait">
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <Routes location={loc}>
                <Route index element={<Overview />} />
                <Route path="invites" element={<Guests />} />
                <Route path="reponses" element={<Responses />} />
                <Route path="evenements" element={<EventsAdmin />} />
                <Route path="cadeaux" element={<GiftsAdmin />} />
                <Route path="contenu" element={<Content />} />
                <Route path="photos" element={<SharedPhotosAdmin />} />
                <Route path="communications" element={<Communications />} />
                <Route path="exports" element={<Exports />} />
                <Route path="parametres" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </AdminProvider>
  );
}
