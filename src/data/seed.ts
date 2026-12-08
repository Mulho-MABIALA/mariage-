import type { AdminGift, EventItem, Invitation, Moment, Photo, SiteConfig } from "@/lib/types";

/**
 * CONTENU D'EXEMPLE — à remplacer par les vraies informations des mariés.
 * Tout est aussi modifiable depuis le Dashboard (/admin).
 * Photos : remplacez les fichiers de public/images en gardant les mêmes noms,
 * ou importez-les depuis Dashboard → Contenu / Galerie.
 */
const img = (n: string) => `${import.meta.env.BASE_URL}images/${n}`;

export const seedConfig: SiteConfig = {
  brideName: "Virna",
  groomName: "Harlow",
  weddingDate: "2027-07-17T15:00",
  timezone: "Africa/Dakar",
  tzLabel: "heure de Dakar (GMT)",
  rsvpDeadline: "2027-06-15T23:59",
  city: "Dakar",
  welcome: "Nous avons la joie de vous inviter à célébrer notre union. Votre présence rendra ce jour inoubliable.",
  storyIntro: "Tout a commencé par un regard, puis une conversation qui ne s'est jamais vraiment arrêtée. Voici les moments qui nous ont menés jusqu'ici.",
  theme: "Un mariage chic et lumineux, entre tradition et modernité : champagne, ivoire et touches dorées.",
  dressRules: "Tenue de soirée élégante pour le mariage et le repas. Tenue traditionnelle bienvenue pour la dot.",
  colorsYes: [
    { hex: "#e9dcc6", name: "Champagne" },
    { hex: "#f6f1ea", name: "Ivoire" },
    { hex: "#b8955f", name: "Or doux" },
    { hex: "#7a5c3e", name: "Caramel" },
    { hex: "#2b2622", name: "Chocolat" },
  ],
  colorsNo: [
    { hex: "#ffffff", name: "Blanc pur" },
    { hex: "#d6283b", name: "Rouge vif" },
  ],
  contacts: [
    { label: "Maître de cérémonie", phone: "+221 77 000 00 00" },
    { label: "Famille de la mariée", phone: "+221 78 000 00 00" },
    { label: "Famille du marié", phone: "+221 76 000 00 00" },
  ],
  siteUrl: typeof window !== "undefined" ? window.location.origin : "https://mariage-virna.example",
  heroImage: img("hero.jpg"),
  universImage: img("univers.jpg"),
  coupleImage: img("couple.jpg"),
  venueImage: img("lieu.jpg"),
  guestCanCancelGift: true,
  askCompanionNames: true,
  afterMessage: "Merci d'avoir partagé ce jour avec nous. Retrouvez nos souvenirs dans la galerie.",
  photosOpen: true, // démo : ouvert pour voir la fonctionnalité — en vrai, ouvrir après le mariage
  photosGuestsOnly: true,
};

export const seedMoments: Moment[] = [
  { id: "m1", year: "2019", title: "La rencontre", text: "Un anniversaire chez des amis communs. Ils ont parlé toute la soirée.", image: img("histoire-1.jpg"), order: 1 },
  { id: "m2", year: "2021", title: "Le premier voyage", text: "Quelques jours au bord de la mer qui ont tout confirmé.", image: img("histoire-2.jpg"), order: 2 },
  { id: "m3", year: "2025", title: "La demande", text: "Un dîner à deux, une bague, et un « oui » plein de larmes.", image: img("histoire-3.jpg"), order: 3 },
  { id: "m4", year: "2027", title: "Le grand jour", text: "Et maintenant, nous voulons écrire la suite avec vous.", image: img("histoire-4.jpg"), order: 4 },
];

export const seedEvents: EventItem[] = [
  { id: "dot", name: "La Dot", description: "Cérémonie traditionnelle et rencontre des deux familles.", date: "2027-07-10", start: "16:00", end: "20:00", venue: "Résidence familiale", address: "Sacré-Cœur 3", city: "Dakar", country: "Sénégal", dressCode: "Tenue traditionnelle", mapsUrl: "https://maps.google.com/?q=Sacre-Coeur+3+Dakar", image: img("evt-dot.jpg"), info: "Arrivée conseillée 30 minutes avant.", addressGuestsOnly: true, order: 1 },
  { id: "mariage", name: "Mariage officiel", description: "Échange des consentements et signature des registres.", date: "2027-07-17", start: "15:00", end: "16:30", venue: "Mairie de Dakar-Plateau", address: "Place de l'Indépendance", city: "Dakar", country: "Sénégal", dressCode: "Tenue de soirée", mapsUrl: "https://maps.google.com/?q=Mairie+Dakar+Plateau", image: img("evt-mariage.jpg"), info: "Pièce d'identité demandée à l'entrée.", addressGuestsOnly: false, order: 2 },
  { id: "repas", name: "Le Repas", description: "Dîner, discours, première danse et soirée dansante.", date: "2027-07-17", start: "19:30", end: "02:00", venue: "Salle de réception", address: "Route des Almadies", city: "Dakar", country: "Sénégal", dressCode: "Tenue de soirée", mapsUrl: "https://maps.google.com/?q=Almadies+Dakar", image: img("evt-repas.jpg"), info: "Parking sur place.", addressGuestsOnly: false, order: 3 },
];

const g = (o: Partial<AdminGift> & Pick<AdminGift, "id" | "name">): AdminGift => ({
  description: "", image: img("cadeau-5.jpg"), quantity: 1, shopName: "", shopAddress: "", city: "", country: "",
  mapsUrl: "", shopUrl: "", status: "available", order: 0, reservedBy: null, reservedAt: null, ...o,
});
export const seedGifts: AdminGift[] = [
  g({ id: "g1", order: 1, name: "Appareil photo instantané", description: "Pour immortaliser nos premiers souvenirs de couple.", image: img("cadeau-1.jpg"), shopName: "Boutique Photo Plateau", shopAddress: "Avenue Pompidou", city: "Dakar", country: "Sénégal", mapsUrl: "https://maps.google.com/?q=Avenue+Pompidou+Dakar" }),
  g({ id: "g2", order: 2, name: "Service de table 12 couverts", description: "Assiettes, verres et couverts pour recevoir nos familles.", image: img("cadeau-2.jpg"), shopName: "Maison & Table", shopAddress: "Sea Plaza", city: "Dakar", country: "Sénégal", mapsUrl: "https://maps.google.com/?q=Sea+Plaza+Dakar", shopUrl: "https://example.com", status: "reserved", reservedBy: { invitationId: "inv-ndiaye", name: "Famille Ndiaye" }, reservedAt: "2026-11-21T09:00:00Z" }),
  g({ id: "g3", order: 3, name: "Participation au voyage de noces", description: "Une contribution libre pour notre premier voyage de mariés.", image: img("cadeau-3.jpg") }),
  g({ id: "g4", order: 4, name: "Décoration de salon", description: "Vases, bougeoirs et linge de maison pour notre premier foyer.", image: img("cadeau-4.jpg"), shopName: "Atelier Déco", shopAddress: "Mermoz", city: "Dakar", country: "Sénégal", mapsUrl: "https://maps.google.com/?q=Mermoz+Dakar", status: "given", reservedBy: { invitationId: "inv-aminata", name: "Aminata Diallo" }, reservedAt: "2026-11-10T12:00:00Z" }),
  g({ id: "g5", order: 5, name: "Carte cadeau", description: "Utilisable dans l'enseigne de votre choix.", image: img("cadeau-5.jpg") }),
  g({ id: "g6", order: 6, name: "Dîner gastronomique", description: "Un dîner en amoureux après le mariage.", image: img("cadeau-6.jpg"), shopName: "Restaurant Les Almadies", shopAddress: "Pointe des Almadies", city: "Dakar", country: "Sénégal", mapsUrl: "https://maps.google.com/?q=Pointe+des+Almadies" }),
];

// Galerie : ajoutez g06.jpg, g07.jpg… dans public/images et une ligne ici (ou passez par Dashboard → Contenu)
const ALTS = [
  "Les mariés enlacés, souriants",
  "Le marié embrasse tendrement le front de la mariée",
  "Les mariés assis main dans la main",
  "La mariée en tenue traditionnelle bleue",
  "Les mariés dans les bras l'un de l'autre",
  "La mariée, élégante en robe bleue",
];
export const seedPhotos: Photo[] = ALTS.map((alt, i) => ({
  id: `p${i + 1}`,
  src: img(`g${String(i + 1).padStart(2, "0")}.jpg`),
  alt,
  order: i + 1,
}));

const emptyRsvp = { selections: {}, companions: "", dietary: "", message: "", updatedAt: null, firstConfirmedAt: null };
export const seedInvitations: Invitation[] = [
  { id: "inv-aminata", tableNumber: "7", token: "aminata", name: "Aminata Diallo", email: "aminata@exemple.com", phone: "+221770000001", type: "individual", seats: 1, eligibleEventIds: ["mariage", "repas"], category: "amis", notes: "", status: "pending", revoked: false, archived: false, createdAt: "2026-11-01T10:00:00Z", rsvp: { ...emptyRsvp }, sends: [] },
  { id: "inv-ndiaye", tableNumber: "1", token: "fam-ndiaye", name: "Famille Ndiaye", email: "ndiaye@exemple.com", phone: "+221770000002", type: "family", seats: 4, eligibleEventIds: ["dot", "mariage", "repas"], category: "famille", notes: "Oncle de la mariée", status: "confirmed", revoked: false, archived: false, createdAt: "2026-11-01T10:05:00Z", rsvp: { selections: { dot: 4, mariage: 3, repas: 4 }, companions: "Awa, Moussa, Fatou", dietary: "1 végétarien", message: "Avec joie !", updatedAt: "2026-11-20T10:12:00Z", firstConfirmedAt: "2026-11-20T10:12:00Z" }, sends: [{ channel: "whatsapp", at: "2026-11-02T09:00:00Z", note: "Lien ouvert dans WhatsApp" }] },
  { id: "inv-jp", tableNumber: "", token: "jean-paul", name: "Jean-Paul Mabiala", email: "", phone: "+242060000003", type: "individual", seats: 2, eligibleEventIds: ["repas"], category: "collègues", notes: "", status: "declined", revoked: false, archived: false, createdAt: "2026-11-02T08:00:00Z", rsvp: { ...emptyRsvp, message: "Désolé, je serai en voyage.", updatedAt: "2026-11-25T18:40:00Z" }, sends: [] },
  { id: "inv-sarr", tableNumber: "1", token: "famille-sarr", name: "Famille Sarr", email: "sarr@exemple.com", phone: "+221770000004", type: "family", seats: 5, eligibleEventIds: ["mariage", "repas"], category: "famille", notes: "", status: "confirmed", revoked: false, archived: false, createdAt: "2026-11-03T08:00:00Z", rsvp: { selections: { mariage: 5, repas: 4 }, companions: "Khady, Ousmane, Bineta, Modou", dietary: "", message: "Félicitations !", updatedAt: "2026-11-28T14:00:00Z", firstConfirmedAt: "2026-11-28T14:00:00Z" }, sends: [{ channel: "email", at: "2026-11-03T09:00:00Z", note: "Brouillon ouvert" }] },
  { id: "inv-koffi", tableNumber: "7", token: "koffi", name: "Koffi Mensah", email: "koffi@exemple.com", phone: "", type: "individual", seats: 2, eligibleEventIds: ["repas"], category: "amis", notes: "+1 autorisé", status: "pending", revoked: false, archived: false, createdAt: "2026-11-05T08:00:00Z", rsvp: { ...emptyRsvp }, sends: [] },
];

/** Album « Photos du mariage » à télécharger (démo : les photos de la galerie) */
export const seedShared = seedPhotos.map((p) => ({ ...p, id: "s" + p.id }));
