import type { SharedPhoto } from "./types";

const extOf = (src: string, type = "") =>
  (type.split("/")[1] || src.split("?")[0].split(".").pop() || "jpg").replace("jpeg", "jpg").slice(0, 4);

async function toBlob(src: string) {
  const r = await fetch(src, { mode: "cors" });
  if (!r.ok) throw new Error("Téléchargement impossible");
  return r.blob();
}

function save(blob: Blob, name: string) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Télécharge une photo (fonctionne aussi pour une image hébergée sur un autre domaine, ex. Supabase Storage). */
export async function downloadPhoto(p: SharedPhoto, base: string, index: number) {
  const b = await toBlob(p.src);
  save(b, `${base}-${String(index + 1).padStart(2, "0")}.${extOf(p.src, b.type)}`);
}

/** Toutes les photos dans un seul fichier .zip (JSZip chargé à la demande). */
export async function downloadZip(photos: SharedPhoto[], base: string, onProgress: (done: number) => void) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  let done = 0;
  for (const [i, p] of photos.entries()) {
    const b = await toBlob(p.src);
    zip.file(`${base}-${String(i + 1).padStart(2, "0")}.${extOf(p.src, b.type)}`, b);
    onProgress(++done);
  }
  save(await zip.generateAsync({ type: "blob" }), `${base}.zip`);
}

export const fileBase = (a: string, b: string) =>
  `mariage-${a}-${b}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");
