import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CalendarDays, Clock, MapPin, Shirt } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "@/lib/api";
import { fireworks, hearts, sideCannons } from "@/lib/fireworks";
import { fmtDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { RsvpPayload } from "@/lib/types";
import Envelope from "@/components/site/Envelope";
import RsvpWizard from "@/components/site/RsvpWizard";
import Sparkles from "@/components/site/Sparkles";
import InviteDialog from "@/components/site/InviteDialog";
import { GiftCard } from "@/components/site/Gifts";

export default function InvitationPage() {
  const { token: param } = useParams();
  const nav = useNavigate();
  const { data, guest, guestToken, openInvitation, leaveInvitation } = useStore();
  const [state, setState] = useState<"loading" | "invalid" | "ok">("loading");
  const [opened, setOpened] = useState(() => { try { return sessionStorage.getItem("mariage-virna:env:" + (param ?? "")) === "1"; } catch { return false; } });
  const [done, setDone] = useState<null | "confirmed" | "declined">(null);
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    const t = param ?? guestToken;
    if (!t) { setState("invalid"); return; }
    openInvitation(t).then((g) => setState(g ? "ok" : "invalid")).catch(() => setState("invalid"));
    // le jeton est retiré de l'URL visible une fois mémorisé (évite qu'il traîne dans un partage d'écran)
  }, [param, guestToken, openInvitation]);

  const cfg = data?.config;
  if (state === "loading" || !cfg) return <div className="grid min-h-svh place-items-center bg-night"><p className="script animate-pulse text-6xl text-gold2">{cfg?.brideName ?? "…"}</p></div>;

  if (state === "invalid" || !guest) return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden bg-night px-6 text-center text-ivory">
      <Sparkles />
      <div className="relative max-w-md">
        <p className="script text-6xl text-gold2">Oups…</p>
        <h1 className="mt-2 font-serif text-3xl italic">Ce lien d'invitation n'est pas valide</h1>
        <p className="mt-3 text-ivory/70">Il a peut-être été renouvelé ou mal copié. Vérifiez le message reçu, ou saisissez votre code.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><button className="btn-light" onClick={() => setAsk(true)}>Saisir mon code</button><Link to="/" className="btn-ghost">Voir le site</Link></div>
      </div>
      <InviteDialog open={ask} onClose={() => setAsk(false)} />
    </div>
  );

  const token = (param ?? guestToken)!;
  const initials = `${cfg.brideName[0]}&${cfg.groomName[0]}`;
  const submit = async (p: RsvpPayload) => {
    await api.submitRsvp(token, p);
    await useStore.getState().refreshGuest();
    await useStore.getState().load();
    setDone(p.decline ? "declined" : "confirmed");
    if (!p.decline) { fireworks(4200); sideCannons(2400); setTimeout(hearts, 900); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const myGifts = data!.gifts.filter((g) => guest.myGiftIds.includes(g.id));

  return (
    <div className="min-h-svh bg-night text-ivory">
      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div key="env" className="relative overflow-hidden" exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.6 }}>
            <Sparkles count={80} />
            <Envelope to={guest.name} initials={initials} onOpened={() => { try { sessionStorage.setItem("mariage-virna:env:" + (param ?? ""), "1"); } catch { /* */ } setOpened(true); }} />
          </motion.div>
        ) : (
          <motion.div key="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
            <header className="relative overflow-hidden px-4 pb-24 pt-8 text-center">
              <div className="absolute inset-0 bg-cover bg-[center_28%] opacity-30" style={{ backgroundImage: `url(${cfg.heroImage})` }} />
              <div className="absolute inset-0 bg-gradient-to-b from-night/40 via-night/70 to-night" />
              <Sparkles count={50} />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <Link to="/" className="inline-flex items-center gap-2 text-sm text-ivory/80 hover:text-ivory"><ArrowLeft size={16} />Le site du mariage</Link>
                  <button onClick={() => { leaveInvitation(); nav("/"); }} className="text-sm text-ivory/60 hover:text-ivory">Ce n'est pas moi</button>
                </div>
                <motion.p className="mt-16 text-xs uppercase tracking-[0.4em] text-gold2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>Cher·e {guest.name}</motion.p>
                <motion.h1 className="script mt-4 text-[clamp(60px,12vw,140px)] leading-none" initial={{ y: 40, opacity: 0, filter: "blur(10px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} transition={{ delay: 0.35, duration: 1.2 }}>
                  {cfg.brideName} &amp; {cfg.groomName}
                </motion.h1>
                <motion.p className="mx-auto mt-6 max-w-[48ch] text-lg text-ivory/85" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>{cfg.welcome}</motion.p>
              </div>
            </header>

            <main className="relative -mt-12 rounded-t-[36px] bg-ivory px-4 pb-24 pt-12 text-ink sm:px-8">
              <div className="mx-auto max-w-5xl">
                <AnimatePresence>
                  {done && (
                    <motion.div initial={{ opacity: 0, scale: 0.9, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="mb-10 rounded-3xl bg-night p-8 text-center text-ivory">
                      <p className="script text-6xl text-gold2">Merci !</p>
                      <p className="mt-2 text-lg">{done === "confirmed" ? "Votre réponse est enregistrée. Nous avons hâte de célébrer avec vous !" : "Votre réponse est enregistrée. Vous nous manquerez."}</p>
                      <button className="lnk mt-4 text-gold2" onClick={() => setDone(null)}>Fermer</button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {guest.tableNumber && guest.status !== "declined" && (
                  <motion.div className="mb-10 flex items-center gap-5 rounded-3xl border border-gold/40 bg-paper p-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <span className="grid size-20 shrink-0 place-items-center rounded-full bg-night font-serif text-3xl font-semibold italic text-gold2">{guest.tableNumber.length <= 3 ? guest.tableNumber : "★"}</span>
                    <div><p className="script text-3xl text-gold">Votre table</p><p className="font-serif text-2xl font-semibold italic">Table {guest.tableNumber}</p><p className="text-sm text-mute">Présentez-vous à cette table au moment du repas.</p></div>
                  </motion.div>
                )}
                <h2 className="cine text-[clamp(36px,6vw,64px)]">Vos événements</h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {guest.events.map((e, i) => {
                    const going = (guest.rsvp.selections[e.id] ?? 0) > 0;
                    return (
                      <motion.article key={e.id} className="overflow-hidden rounded-3xl border border-line bg-white" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                        <div className="relative h-40"><img src={e.image} alt={e.name} className="h-full w-full object-cover" />
                          {going && <span className="absolute right-3 top-3 rounded-full bg-ok px-3 py-1 text-xs font-bold text-white">Vous venez · {guest.rsvp.selections[e.id]} pers.</span>}</div>
                        <div className="space-y-1.5 p-5 text-sm">
                          <h3 className="font-serif text-3xl font-semibold italic">{e.name}</h3>
                          <p className="flex gap-2"><CalendarDays size={16} className="text-gold" />{fmtDate(e.date)}</p>
                          <p className="flex gap-2"><Clock size={16} className="text-gold" />{e.start}{e.end && ` – ${e.end}`}</p>
                          <p className="flex gap-2"><MapPin size={16} className="text-gold" />{e.venue}, {e.address}, {e.city}</p>
                          <p className="flex gap-2"><Shirt size={16} className="text-gold" />{e.dressCode}</p>
                          {e.info && <p className="text-mute">{e.info}</p>}
                          {e.mapsUrl && <a href={e.mapsUrl} target="_blank" rel="noopener" className="lnk mt-2 inline-block">Itinéraire →</a>}
                        </div>
                      </motion.article>
                    );
                  })}
                </div>

                <section className="mt-14 rounded-[32px] bg-paper p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,.4)] sm:p-10" aria-label="Confirmation de présence">
                  <p className="script text-4xl text-gold">RSVP</p>
                  <RsvpWizard key={guest.rsvp.updatedAt ?? "new"} guest={guest} cfg={cfg} onSubmit={submit} />
                </section>

                {cfg.photosOpen && (
                  <Link to="/photos" className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-night p-6 text-ivory transition hover:-translate-y-1">
                    <span><span className="script block text-3xl text-gold2">Souvenirs</span><span className="font-serif text-2xl font-semibold italic">Voir et télécharger les photos du mariage</span></span>
                    <span className="btn-light btn-sm">Ouvrir l'album →</span>
                  </Link>
                )}

                <section className="mt-14">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <h2 className="cine text-[clamp(36px,6vw,64px)]">Liste de cadeaux</h2>
                    <Link to="/#cadeaux" onClick={() => setTimeout(() => document.getElementById("cadeaux")?.scrollIntoView(), 600)} className="lnk">Voir toute la liste</Link>
                  </div>
                  <p className="mt-2 text-mute">{myGifts.length ? "Les cadeaux que vous avez réservés :" : "Vous n'avez réservé aucun cadeau. Voici ceux encore disponibles :"}</p>
                  <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
                    {(myGifts.length ? myGifts : data!.gifts.filter((g) => g.status === "available").slice(0, 3)).map((g) => (
                      <GiftCard key={g.id} g={g} onOpen={() => nav("/#cadeaux")} onInvite={() => undefined} />
                    ))}
                  </div>
                </section>
              </div>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
