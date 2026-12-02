export const fmtDate = (d: string, o: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) =>
  new Date(d.length === 10 ? d + "T12:00" : d).toLocaleDateString("fr-FR", o);

export const fmtTime = (d: string) => (d.includes("T") ? d.split("T")[1].slice(0, 5) : d.slice(0, 5)).replace(":", "h");

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Jeton d'invitation : 24 octets aléatoires cryptographiques, encodés base64url (32 caractères). */
export function newToken() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const inviteLink = (siteUrl: string, token: string) => {
  const hash = import.meta.env.VITE_ROUTER === "hash";
  return `${siteUrl.replace(/\/$/, "")}${hash ? "/#" : ""}/invitation/${token}`;
};

export const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
export const mailLink = (to: string, subject: string, body: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** Réduit une image côté navigateur avant envoi (performance mobile). */
export async function compressImage(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", quality));
}
