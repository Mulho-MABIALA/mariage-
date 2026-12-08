export type ID = string;

export interface Color { hex: string; name: string }
export interface Contact { label: string; phone: string }

export interface SiteConfig {
  brideName: string;
  groomName: string;
  /** Date et heure locales du mariage, format "YYYY-MM-DDTHH:mm" */
  weddingDate: string;
  /** Fuseau IANA de référence, ex. "Africa/Dakar" */
  timezone: string;
  tzLabel: string;
  /** Date limite RSVP (même fuseau), format "YYYY-MM-DDTHH:mm" */
  rsvpDeadline: string;
  city: string;
  welcome: string;
  storyIntro: string;
  theme: string;
  dressRules: string;
  colorsYes: Color[];
  colorsNo: Color[];
  contacts: Contact[];
  siteUrl: string;
  heroImage: string;
  universImage: string;
  coupleImage: string;
  venueImage: string;
  /** L'invité peut-il annuler lui-même sa réservation de cadeau ? */
  guestCanCancelGift: boolean;
  /** Demander les noms des accompagnants */
  askCompanionNames: boolean;
  /** Message affiché après la date du mariage */
  afterMessage: string;
  /** Espace « Photos du mariage » ouvert aux visiteurs */
  photosOpen: boolean;
  /** Téléchargement réservé aux invités (lien d'invitation requis) */
  photosGuestsOnly: boolean;
}

export interface Moment { id: ID; year: string; title: string; text: string; image: string; order: number }

export interface EventItem {
  id: ID;
  name: string;
  description: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:mm
  end: string;
  venue: string;
  address: string;
  city: string;
  country: string;
  dressCode: string;
  mapsUrl: string;
  image: string;
  info: string;
  /** Si vrai, l'adresse n'est affichée qu'aux invités de cet événement */
  addressGuestsOnly: boolean;
  order: number;
}

export type GiftStatus = "available" | "reserved" | "given";
export interface Gift {
  id: ID;
  name: string;
  description: string;
  image: string;
  quantity: number;
  shopName: string;
  shopAddress: string;
  city: string;
  country: string;
  mapsUrl: string;
  shopUrl: string;
  status: GiftStatus;
  order: number;
}
export interface AdminGift extends Gift {
  reservedBy: { invitationId: ID; name: string } | null;
  reservedAt: string | null;
}

export interface Photo { id: ID; src: string; alt: string; order: number }

/** Photo partagée en téléchargement (album du jour J, souvent en pleine résolution) */
export type SharedPhoto = Photo;
export interface SharedAlbum { status: "ok" | "closed" | "guests-only"; photos: SharedPhoto[] }

export type InvitationType = "individual" | "family";
export type RsvpStatus = "pending" | "confirmed" | "declined";
export type Category = "famille" | "amis" | "collègues" | "autre";

export interface Rsvp {
  /** nombre de participants par événement sélectionné */
  selections: Record<ID, number>;
  companions: string;
  dietary: string;
  message: string;
  updatedAt: string | null;
  firstConfirmedAt: string | null;
}

export interface SendLog { channel: "email" | "whatsapp" | "copie"; at: string; note: string }

export interface Invitation {
  id: ID;
  /** Le jeton en clair n'est visible que par les administrateurs */
  token: string;
  name: string;
  email: string;
  phone: string;
  type: InvitationType;
  seats: number;
  eligibleEventIds: ID[];
  category: Category;
  notes: string;
  /** Numéro ou nom de table (ex. "12", "Table d'honneur"). Vide = non attribuée */
  tableNumber: string;
  status: RsvpStatus;
  revoked: boolean;
  archived: boolean;
  createdAt: string;
  rsvp: Rsvp;
  sends: SendLog[];
}

export interface HistoryEntry {
  id: ID;
  invitationId: ID;
  invitationName: string;
  at: string;
  origin: "invité" | "administrateur";
  before: string;
  after: string;
}

export interface AuditEntry { id: ID; at: string; actor: string; action: string; detail: string }

export interface GuestView {
  id: ID;
  name: string;
  type: InvitationType;
  seats: number;
  status: RsvpStatus;
  events: EventItem[];
  rsvp: Rsvp;
  tableNumber: string;
  deadline: string;
  locked: boolean;
  myGiftIds: ID[];
}

export interface RsvpPayload {
  decline: boolean;
  selections: Record<ID, number>;
  companions: string;
  dietary: string;
  message: string;
}

export interface PublicData {
  config: SiteConfig;
  moments: Moment[];
  events: EventItem[];
  gifts: Gift[];
  photos: Photo[];
}

export interface AdminSession { email: string; role: "owner" | "admin" | "viewer" }

export interface Api {
  mode: "demo" | "supabase";
  // public
  getPublicData(): Promise<PublicData>;
  // invité (par jeton)
  getInvitation(token: string): Promise<GuestView | null>;
  submitRsvp(token: string, payload: RsvpPayload): Promise<GuestView>;
  reserveGift(token: string, giftId: ID): Promise<void>;
  cancelGift(token: string, giftId: ID): Promise<void>;
  // admin
  signIn(email: string, password: string): Promise<AdminSession>;
  signOut(): Promise<void>;
  getSession(): Promise<AdminSession | null>;
  listInvitations(): Promise<Invitation[]>;
  saveInvitation(inv: Partial<Invitation> & { id?: ID }): Promise<Invitation>;
  regenerateToken(id: ID): Promise<string>;
  setRevoked(id: ID, revoked: boolean): Promise<void>;
  setArchived(id: ID, archived: boolean): Promise<void>;
  deleteInvitation(id: ID): Promise<void>;
  adminSetRsvp(id: ID, payload: RsvpPayload): Promise<void>;
  logSend(id: ID, channel: SendLog["channel"], note?: string): Promise<void>;
  listHistory(): Promise<HistoryEntry[]>;
  listAudit(): Promise<AuditEntry[]>;
  saveEvent(e: EventItem): Promise<void>;
  deleteEvent(id: ID): Promise<void>;
  listAdminGifts(): Promise<AdminGift[]>;
  saveGift(g: Gift): Promise<void>;
  deleteGift(id: ID): Promise<void>;
  setGiftGiven(id: ID, given: boolean): Promise<void>;
  adminCancelReservation(id: ID): Promise<void>;
  saveConfig(c: SiteConfig): Promise<void>;
  saveMoment(m: Moment): Promise<void>;
  deleteMoment(id: ID): Promise<void>;
  savePhotos(p: Photo[]): Promise<void>;
  uploadImage(file: File, opts?: { full?: boolean }): Promise<string>;
  /** Album à télécharger : vérifie l'ouverture et, si besoin, le jeton de l'invité */
  getSharedAlbum(token: string | null): Promise<SharedAlbum>;
  listSharedPhotos(): Promise<SharedPhoto[]>;
  saveSharedPhotos(p: SharedPhoto[]): Promise<void>;
  resetDemo?(): Promise<void>;
}

export class ApiError extends Error {}
