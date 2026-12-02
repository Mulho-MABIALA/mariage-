-- Contenu d'exemple (facultatif) — à adapter ou supprimer avant la mise en production.
-- Les images pointent vers /images/... servies par le site (dossier public/images).

insert into site_config (id, data) values (1, '{
  "brideName":"Virna","groomName":"Arnaud","weddingDate":"2027-07-17T15:00","timezone":"Africa/Dakar",
  "tzLabel":"heure de Dakar (GMT)","rsvpDeadline":"2027-06-15T23:59","city":"Dakar",
  "welcome":"Nous avons la joie de vous inviter à célébrer notre union. Votre présence rendra ce jour inoubliable.",
  "storyIntro":"Tout a commencé par un regard, puis une conversation qui ne s''est jamais vraiment arrêtée.",
  "theme":"Un mariage chic et lumineux, entre tradition et modernité : champagne, ivoire et touches dorées.",
  "dressRules":"Tenue de soirée élégante pour le mariage et le repas. Tenue traditionnelle bienvenue pour la dot.",
  "colorsYes":[{"hex":"#e9dcc6","name":"Champagne"},{"hex":"#f6f1ea","name":"Ivoire"},{"hex":"#b8955f","name":"Or doux"},{"hex":"#7a5c3e","name":"Caramel"},{"hex":"#2b2622","name":"Chocolat"}],
  "colorsNo":[{"hex":"#ffffff","name":"Blanc pur"},{"hex":"#d6283b","name":"Rouge vif"}],
  "contacts":[{"label":"Maître de cérémonie","phone":"+221 77 000 00 00"}],
  "siteUrl":"https://mariage-virna.example",
  "heroImage":"/images/hero.jpg","universImage":"/images/univers.jpg","coupleImage":"/images/couple.jpg","venueImage":"/images/lieu.jpg",
  "guestCanCancelGift":true,"askCompanionNames":true,
  "afterMessage":"Merci d''avoir partagé ce jour avec nous. Retrouvez nos souvenirs dans la galerie."
}') on conflict (id) do update set data = excluded.data;

insert into events (id, name, description, date, start_time, end_time, venue, address, city, country, dress_code, maps_url, image, info, address_guests_only, sort) values
 ('dot','La Dot','Cérémonie traditionnelle et rencontre des deux familles.','2027-07-10','16:00','20:00','Résidence familiale','Sacré-Cœur 3','Dakar','Sénégal','Tenue traditionnelle','https://maps.google.com/?q=Sacre-Coeur+3+Dakar','/images/evt-dot.jpg','Arrivée conseillée 30 minutes avant.',true,1),
 ('mariage','Mariage officiel','Échange des consentements et signature des registres.','2027-07-17','15:00','16:30','Mairie de Dakar-Plateau','Place de l''Indépendance','Dakar','Sénégal','Tenue de soirée','https://maps.google.com/?q=Mairie+Dakar+Plateau','/images/evt-mariage.jpg','Pièce d''identité demandée.',false,2),
 ('repas','Le Repas','Dîner, discours, première danse et soirée dansante.','2027-07-17','19:30','02:00','Salle de réception','Route des Almadies','Dakar','Sénégal','Tenue de soirée','https://maps.google.com/?q=Almadies+Dakar','/images/evt-repas.jpg','Parking sur place.',false,3)
on conflict (id) do nothing;

insert into moments (id, year, title, text, image, sort) values
 ('m1','2019','La rencontre','Un anniversaire chez des amis communs.','/images/histoire-1.jpg',1),
 ('m2','2021','Le premier voyage','Quelques jours au bord de la mer.','/images/histoire-2.jpg',2),
 ('m3','2025','La demande','Un dîner à deux, une bague, et un « oui ».','/images/histoire-3.jpg',3),
 ('m4','2027','Le grand jour','Et maintenant, la suite avec vous.','/images/histoire-4.jpg',4)
on conflict (id) do nothing;

insert into gifts (id, name, description, image, shop_name, shop_address, city, country, maps_url, sort) values
 ('g1','Appareil photo instantané','Pour immortaliser nos premiers souvenirs.','/images/cadeau-1.jpg','Boutique Photo Plateau','Avenue Pompidou','Dakar','Sénégal','https://maps.google.com/?q=Avenue+Pompidou+Dakar',1),
 ('g2','Service de table 12 couverts','Pour recevoir nos familles.','/images/cadeau-2.jpg','Maison & Table','Sea Plaza','Dakar','Sénégal','',2),
 ('g3','Participation au voyage de noces','Une contribution libre.','/images/cadeau-3.jpg','','','','','',3)
on conflict (id) do nothing;

insert into photos (id, src, alt, sort)
select 'p' || n, '/images/g' || lpad(n::text, 2, '0') || '.jpg', 'Photo des mariés ' || n, n from generate_series(1, 12) n
on conflict (id) do nothing;

-- PREMIER ADMINISTRATEUR : créez d'abord le compte dans Supabase → Authentication → Users,
-- puis exécutez (en remplaçant l'e-mail) :
-- insert into admins (user_id, email, role) select id, email, 'owner' from auth.users where email = 'virna@exemple.com';
