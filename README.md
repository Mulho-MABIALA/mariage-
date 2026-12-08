# 💍 Mariage Virna — site de mariage complet

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · GSAP 3 (ScrollTrigger, SplitText) · Lenis · Motion · canvas-confetti · Recharts · Supabase

Site public animé (style cinéma) + invitations personnalisées + RSVP + liste de cadeaux + Dashboard des mariés.

---

## 1. Lancer le projet (2 minutes)

Prérequis : **Node.js 20 ou plus** (`node -v`).

```bash
npm install
npm run dev
```

Ouvrez http://localhost:5173

| Page | Adresse |
|---|---|
| Site public | `/` |
| Invitation d'un invité | `/invitation/aminata` (démo) |
| Dashboard des mariés | `/admin` — mot de passe démo : `virna2027` |

Codes d'invitation de démo : `aminata`, `fam-ndiaye`, `famille-sarr`, `koffi`, `jean-paul`.

Autres commandes :

```bash
npm run build     # version de production dans dist/
npm run preview   # tester la version de production
npm run typecheck # vérification TypeScript
```

---

## 2. Mode DÉMO ou mode PRODUCTION

- **Sans fichier `.env`** → mode **démo** : tout fonctionne, les données sont stockées dans le navigateur (localStorage). Idéal pour montrer le site aux mariés.
- **Avec Supabase** → mode **production** : vraie base de données, vrais comptes, règles appliquées côté serveur.

### Brancher Supabase

1. Créez un projet sur https://supabase.com
2. **SQL Editor** → exécutez dans l'ordre `001_schema.sql`, (facultatif) `002_seed.sql`, puis `003_tables_et_photos.sql` (dossier `supabase/migrations/`)
3. **Authentication → Users** → créez le compte de chaque marié
4. Dans le SQL Editor, donnez-leur l'accès :
   ```sql
   insert into admins (user_id, email, role)
   select id, email, 'owner' from auth.users where email = 'virna@exemple.com';
   ```
   Rôles : `owner` (tout + gestion des admins), `admin` (tout), `viewer` (lecture seule).
5. Copiez `.env.example` en `.env` et remplissez :
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
6. `npm run dev` → le site utilise maintenant Supabase.

### Ce qui est sécurisé côté serveur (fonctions SQL)

| Règle du cahier des charges | Où |
|---|---|
| Jeton aléatoire 24 octets, stocké en **empreinte SHA-256** | `hash_token`, `admin_create_invitation` |
| Révocation / régénération du lien | `admin_regenerate_token`, colonne `revoked` |
| Seuls les événements éligibles sont acceptés | `_apply_rsvp` |
| Nombre de participants ≤ places autorisées | `_apply_rsvp` |
| Blocage après la date limite (fuseau défini) | `rsvp_locked`, `submit_rsvp` |
| Modification exceptionnelle par un admin + historique | `admin_set_rsvp`, `rsvp_history` |
| Réservation de cadeau **atomique** (un seul réservataire) | `reserve_gift` (UPDATE … WHERE status='available') |
| Identité du réservataire jamais exposée au public | vue `public_gifts` |
| Adresse d'un événement réservée aux invités | vue `public_events` + `address_guests_only` |
| Accès Dashboard réservé aux comptes autorisés | RLS + table `admins` |
| Journal des opérations | `audit_log` |

Les règles ont été testées sur PostgreSQL 16 (jeton invalide, événement non éligible, dépassement de places, double réservation, échéance dépassée, modification admin, régénération du lien).

---

## 3. Remplacer les photos

**Option rapide :** remplacez les fichiers de `public/images/` en gardant **exactement les mêmes noms** :

| Fichier | Où il apparaît |
|---|---|
| `hero.jpg` | Grande photo de l'intro |
| `univers.jpg` | Photo qui rétrécit en carte |
| `couple.jpg` | Portrait « Notre histoire » |
| `lieu.jpg` | Infos pratiques |
| `g01.jpg` … `g06.jpg` | Galerie (ajoutez g07, g08… + une ligne dans `seed.ts`, ou via le Dashboard) |
| `histoire-1.jpg` … `histoire-4.jpg` | Moments de l'histoire |
| `evt-dot.jpg`, `evt-mariage.jpg`, `evt-repas.jpg` | Cartes du programme |
| `dress-1.jpg` … `dress-3.jpg` | Inspirations dress code |
| `cadeau-1.jpg` … `cadeau-6.jpg` | Liste de cadeaux |

Conseil : JPG, environ 1600 px de large, moins de 400 Ko.

**Option Dashboard :** `/admin/contenu` → « Choisir une photo » / « Ajouter des photos » (redimensionnées automatiquement ; envoyées dans Supabase Storage en production).

Les textes d'exemple (prénom du marié, dates, lieux, téléphones) sont dans `src/data/seed.ts` et modifiables depuis le Dashboard.

---

## 4. Numéros de table et photos à télécharger

- **Table** : Dashboard → Invités → créer/modifier une invitation → « Numéro de table » (ex. `12` ou `Table d'honneur`). L'invité voit sa table sur son invitation (sauf s'il a décliné). Bouton **Plan de table** : invités regroupés par table avec le nombre de personnes confirmées. La table figure aussi dans les exports.
- **Photos du mariage** : Dashboard → **Photos à télécharger** → ajoutez les photos (qualité originale en production), « Publier l'album », puis cochez « Espace photos ouvert ». Les invités ont une page `/photos` : téléchargement photo par photo ou **tout l'album en .zip**. Option « Réservé aux invités » (lien d'invitation requis, vérifié côté serveur).

## 5. Animations

| Effet | Fichier |
|---|---|
| Écran d'ouverture (monogramme + rideau) | `components/site/Preloader.tsx` |
| Intro épinglée : zoom, titres lettre par lettre, prénoms + **feu d'artifice** | `Intro.tsx` |
| Scroll fluide amorti | `hooks/useSmoothScroll.ts` (Lenis) |
| Bandeau infini qui accélère/s'incline avec le scroll | `Marquee.tsx` |
| Photo plein écran → carte arrondie | `Univers.tsx` |
| Frise de l'histoire qui se dessine + parallaxe | `Story.tsx` |
| Compte à rebours à chiffres qui défilent | `Countdown.tsx` |
| Programme épinglé à défilement horizontal + cartes 3D | `Program.tsx` |
| Polaroïds qui volent sur fond flou + mosaïque | `Gallery.tsx`, `Lightbox.tsx` |
| **Enveloppe 3D** : sceau qui se brise, carte qui sort, confettis | `Envelope.tsx` |
| Canons de confettis + cœurs à la confirmation | `lib/fireworks.ts` |
| Particules dorées (bokeh) | `Sparkles.tsx` |
| Curseur doré (ordinateur) | `Cursor.tsx` |

Toutes les animations se désactivent si l'appareil demande « réduire les animations ».

Couleurs et polices : `src/index.css` (bloc `@theme`).

---

## 6. Mise en ligne

**Vercel** : importez le dépôt, ajoutez les variables `VITE_SUPABASE_*`, déployez (`vercel.json` gère les liens `/invitation/...`).
**Netlify** : build `npm run build`, dossier `dist` (`public/_redirects` gère les liens).
**Hébergement sans réécriture d'URL** (cPanel, GitHub Pages) : mettez `VITE_ROUTER=hash` dans `.env` → les liens deviennent `/#/invitation/...`.

Pensez à renseigner l'adresse finale dans Dashboard → Paramètres → « Adresse publique du site » (sert à fabriquer les liens d'invitation).

---

## 7. Structure

```
src/
  pages/            Home (site public), Invitation (enveloppe + RSVP)
  components/site/  sections animées du site
  admin/            Dashboard (layout, contexte, pages)
  lib/
    types.ts        modèle de données
    api.ts          choisit Démo ou Supabase
    localApi.ts     mode démo (mêmes règles que le serveur)
    supabaseApi.ts  mode production
    rules.ts        règles RSVP, fuseaux horaires
    stats.ts        statistiques (personnes uniques vs participations)
  data/seed.ts      contenu d'exemple
supabase/migrations/ schéma, sécurité, fonctions, données d'exemple
```

---

## 8. Points restant à arbitrer (cahier des charges §18)

Prénom du marié, dates réelles, date limite RSVP, fuseau, comptes administrateurs, règles d'annulation de cadeau, publication immédiate ou non, durée de conservation, domaine.

**Envoi automatique d'e-mails** (récapitulatif RSVP, relances) : non branché. Aujourd'hui le Dashboard prépare les messages WhatsApp / e-mail que les mariés envoient eux-mêmes (et l'envoi est noté comme « ouvert », jamais comme « délivré »). Pour l'automatiser : une Edge Function Supabase appelée après `submit_rsvp`, avec un fournisseur comme Resend ou Brevo.
