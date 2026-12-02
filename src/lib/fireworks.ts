import confetti from "canvas-confetti";

const GOLD = ["#d9c19a", "#b8955f", "#f6f1ea", "#ffffff", "#e9dcc6"];
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Feu d'artifice doré : plusieurs explosions en hauteur pendant `ms`. */
export function fireworks(ms = 3500) {
  if (reduced()) return;
  const end = Date.now() + ms;
  const iv = window.setInterval(() => {
    const left = end - Date.now();
    if (left <= 0) return window.clearInterval(iv);
    const n = 45 * (left / ms);
    const base = { startVelocity: 32, spread: 360, ticks: 70, zIndex: 120, colors: GOLD, scalar: 0.9, gravity: 0.9 };
    confetti({ ...base, particleCount: n, origin: { x: 0.1 + Math.random() * 0.3, y: Math.random() * 0.4 + 0.05 } });
    confetti({ ...base, particleCount: n, origin: { x: 0.6 + Math.random() * 0.3, y: Math.random() * 0.4 + 0.05 } });
  }, 260);
}

/** Canons de confettis depuis les deux bords (sortie d'église). */
export function sideCannons(ms = 2200) {
  if (reduced()) return;
  const end = Date.now() + ms;
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: GOLD, zIndex: 120 });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: GOLD, zIndex: 120 });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

/** Pluie de cœurs / pétales. */
export function hearts() {
  if (reduced()) return;
  const heart = confetti.shapeFromPath({ path: "M167 72c19-38 37-52 67-52 51 0 77 43 77 75 0 46-37 93-144 175C60 188 23 141 23 95c0-32 26-75 77-75 30 0 48 14 67 52z" });
  confetti({ particleCount: 60, spread: 110, startVelocity: 38, origin: { y: 0.6 }, shapes: [heart], colors: ["#e8b4b8", "#d9c19a", "#f6f1ea"], scalar: 1.6, zIndex: 120 });
}

/** Petite explosion au point d'un clic. */
export function burstAt(x: number, y: number) {
  if (reduced()) return;
  confetti({ particleCount: 40, spread: 70, startVelocity: 25, origin: { x: x / innerWidth, y: y / innerHeight }, colors: GOLD, zIndex: 120, scalar: 0.8 });
}
