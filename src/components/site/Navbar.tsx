import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { scrollToId } from "@/hooks/useSmoothScroll";
import { useStore } from "@/lib/store";

const LINKS = [["histoire", "Notre histoire"], ["programme", "Programme"], ["dresscode", "Dress code"], ["galerie", "Galerie"], ["cadeaux", "Cadeaux"], ["infos", "Infos pratiques"]] as const;

export default function Navbar({ onInvite }: { onInvite: () => void }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const guest = useStore((s) => s.guest);
  const cfg = useStore((s) => s.data?.config);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 400 && !open);
    setSolid(y > window.innerHeight * 0.9);
  });
  const go = (id: string) => { setOpen(false); scrollToId(id); };

  return (
    <>
      <motion.nav animate={{ y: hidden ? "-110%" : 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 px-[max(4vw,16px)] py-3.5 text-ivory transition-colors duration-500 ${solid ? "bg-night/85 backdrop-blur-md" : ""}`}>
        <button onClick={() => go("top")} className="script text-3xl leading-none" aria-label="Retour en haut">{cfg?.brideName ?? "Virna"}</button>
        <ul className="hidden items-center gap-7 text-[13px] font-semibold lg:flex">
          {LINKS.map(([id, l]) => (
            <li key={id}><button onClick={() => go(id)} className="group relative opacity-85 hover:opacity-100">{l}<span className="absolute -bottom-1 left-0 h-px w-0 bg-gold2 transition-all duration-500 group-hover:w-full" /></button></li>
          ))}
          {cfg?.photosOpen && <li><Link to="/photos" className="text-gold2 hover:text-ivory">Photos</Link></li>}
        </ul>
        <div className="flex items-center gap-2">
          {guest ? (
            <Link to="/invitation" className="btn-ghost btn-sm hidden sm:inline-flex">Bonjour {guest.name.split(" ")[0]}</Link>
          ) : (
            <button onClick={onInvite} className="btn-ghost btn-sm hidden sm:inline-flex">Mon invitation</button>
          )}
          <button className="grid size-11 place-items-center lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        </div>
      </motion.nav>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-40 flex flex-col justify-center bg-night px-8 text-ivory lg:hidden"
            initial={{ clipPath: "circle(0% at 95% 4%)" }} animate={{ clipPath: "circle(150% at 95% 4%)" }} exit={{ clipPath: "circle(0% at 95% 4%)" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}>
            {LINKS.map(([id, l], i) => (
              <motion.button key={id} onClick={() => go(id)} className="cine py-2 text-left text-5xl"
                initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.06 }}>{l}</motion.button>
            ))}
            {cfg?.photosOpen && <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.62 }}><Link to="/photos" className="cine block py-2 text-5xl text-gold2">Photos</Link></motion.div>}
            <motion.button onClick={() => { setOpen(false); onInvite(); }} className="btn-light mt-8 self-start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
              Mon invitation
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
