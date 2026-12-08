import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { ScrollTrigger } from "@/lib/gsap";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import { fmtDate } from "@/lib/format";
import Preloader from "@/components/site/Preloader";
import Cursor from "@/components/site/Cursor";
import Navbar from "@/components/site/Navbar";
import Intro from "@/components/site/Intro";
import Marquee from "@/components/site/Marquee";
import Univers from "@/components/site/Univers";
import Story from "@/components/site/Story";
import Countdown from "@/components/site/Countdown";
import Program from "@/components/site/Program";
import DressCode from "@/components/site/DressCode";
import Gallery from "@/components/site/Gallery";
import Gifts from "@/components/site/Gifts";
import Infos from "@/components/site/Infos";
import Footer from "@/components/site/Footer";
import PhotosCta from "@/components/site/PhotosCta";
import InviteDialog from "@/components/site/InviteDialog";

const SEEN = "mariage-virna:intro-seen";

export default function Home() {
  const data = useStore((s) => s.data);
  const error = useStore((s) => s.error);
  const [ready, setReady] = useState(() => { try { return sessionStorage.getItem(SEEN) === "1"; } catch { return false; } });
  const [invite, setInvite] = useState(false);
  useSmoothScroll();

  useEffect(() => {
    if (!data) return;
    document.title = `Mariage ${data.config.brideName} & ${data.config.groomName}`;
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    addEventListener("load", () => ScrollTrigger.refresh());
    return () => clearTimeout(t);
  }, [data, ready]);

  if (error) return <div className="grid min-h-screen place-items-center bg-night p-8 text-center text-ivory"><p>Le site est momentanément indisponible.<br /><small className="text-ivory/60">{error}</small></p></div>;
  if (!data) return <div className="min-h-screen bg-night" />;
  const { config: cfg, events, gifts, photos, moments } = data;
  const openInvite = () => setInvite(true);

  return (
    <>
      {!ready && (
        <Preloader names={[cfg.brideName, cfg.groomName]} images={[cfg.heroImage, cfg.universImage]}
          onDone={() => { try { sessionStorage.setItem(SEEN, "1"); } catch { /* */ } setReady(true); }} />
      )}
      <Cursor />
      <Navbar onInvite={openInvite} />
      <main>
        <Intro cfg={cfg} ready={ready} onInvite={openInvite} />
        <Marquee text={`${cfg.brideName} & ${cfg.groomName} · ${fmtDate(cfg.weddingDate, { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, ".")}`} />
        <Univers cfg={cfg} />
        <Story cfg={cfg} moments={moments} />
        <Countdown cfg={cfg} />
        <Program events={events} onInvite={openInvite} />
        <DressCode cfg={cfg} />
        <Gallery photos={photos} background={photos[0]?.src ?? cfg.heroImage} />
        <Marquee text="Amour · Famille · Fête" dark />
        <Gifts gifts={gifts} onInvite={openInvite} />
        <Infos cfg={cfg} events={events} />
        <PhotosCta cfg={cfg} />
      </main>
      <Footer cfg={cfg} onInvite={openInvite} />
      <InviteDialog open={invite} onClose={() => setInvite(false)} />
    </>
  );
}
