-- =====================================================================
--  MARIAGE VIRNA — schéma Supabase (PostgreSQL)
--  À exécuter dans Supabase → SQL Editor (ou `supabase db push`).
--  Règles métier appliquées CÔTÉ SERVEUR :
--   • jeton d'invitation stocké sous forme d'empreinte SHA-256
--   • événements éligibles / places max / date limite vérifiés en SQL
--   • réservation de cadeau atomique (un seul réservataire)
--   • identité du réservataire jamais exposée au public
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tables ----------
create table if not exists public.site_config (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.moments (
  id text primary key, year text not null default '', title text not null, text text not null default '',
  image text not null default '', sort int not null default 0
);

create table if not exists public.events (
  id text primary key, name text not null, description text not null default '',
  date date not null, start_time text not null default '', end_time text not null default '',
  venue text not null default '', address text not null default '', city text not null default '', country text not null default '',
  dress_code text not null default '', maps_url text not null default '', image text not null default '', info text not null default '',
  address_guests_only boolean not null default false, sort int not null default 0
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  name text not null, email text not null default '', phone text not null default '',
  type text not null default 'individual' check (type in ('individual','family')),
  seats int not null default 1 check (seats between 1 and 50),
  eligible_event_ids text[] not null default '{}',
  category text not null default 'autre' check (category in ('famille','amis','collègues','autre')),
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending','confirmed','declined')),
  revoked boolean not null default false, archived boolean not null default false,
  rsvp jsonb not null default '{"selections":{},"companions":"","dietary":"","message":"","updatedAt":null,"firstConfirmedAt":null}'::jsonb,
  sends jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Jeton en clair : lisible uniquement par les administrateurs (pour recopier le lien).
create table if not exists public.invitation_secrets (
  invitation_id uuid primary key references public.invitations(id) on delete cascade,
  token text not null
);

create table if not exists public.gifts (
  id text primary key, name text not null, description text not null default '', image text not null default '',
  quantity int not null default 1 check (quantity >= 1),
  shop_name text not null default '', shop_address text not null default '', city text not null default '', country text not null default '',
  maps_url text not null default '', shop_url text not null default '',
  status text not null default 'available' check (status in ('available','reserved','given')),
  reserved_by uuid references public.invitations(id) on delete set null,
  reserved_at timestamptz, sort int not null default 0
);

create table if not exists public.photos (
  id text primary key, src text not null, alt text not null default '', sort int not null default 0
);

create table if not exists public.rsvp_history (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations(id) on delete cascade,
  invitation_name text not null, at timestamptz not null default now(),
  origin text not null check (origin in ('invité','administrateur')),
  before text not null, after text not null
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('owner','admin','viewer'))
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  actor text not null, action text not null, detail text not null default ''
);

-- ---------- Helpers ----------
create or replace function public.is_admin(p_write boolean default false)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid() and (not p_write or role <> 'viewer'));
$$;

create or replace function public.hash_token(p_token text)
returns text language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.new_token()
returns text language sql volatile set search_path = public, extensions as $$
  select translate(rtrim(encode(extensions.gen_random_bytes(24), 'base64'), '='), '+/', '-_');
$$;

create or replace function public.config_value(p_key text)
returns text language sql stable security definer set search_path = public as $$
  select data ->> p_key from site_config where id = 1;
$$;

create or replace function public.rsvp_locked()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (config_value('rsvpDeadline')::timestamp at time zone coalesce(config_value('timezone'), 'UTC')) < now(),
    false);
$$;

create or replace function public.rsvp_summary(p_status text, p_sel jsonb)
returns text language sql stable security definer set search_path = public as $$
  select case p_status
    when 'pending' then 'En attente'
    when 'declined' then 'Refusé'
    else 'Confirmé : ' || coalesce((
      select string_agg(coalesce(e.name, s.key) || ' ×' || s.value, ', ' order by e.sort)
      from jsonb_each_text(p_sel) s left join events e on e.id = s.key), '')
  end;
$$;

create or replace function public.log_audit(p_action text, p_detail text)
returns void language sql security definer set search_path = public as $$
  insert into audit_log(actor, action, detail)
  values (coalesce((select email from admins where user_id = auth.uid()), 'système'), p_action, p_detail);
$$;

-- Application d'une réponse (validation stricte)
create or replace function public._apply_rsvp(p_inv invitations, p_payload jsonb, p_origin text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_decline boolean := coalesce((p_payload ->> 'decline')::boolean, false);
  v_sel jsonb := '{}'::jsonb;
  v_status text;
  r record;
  v_n int;
  v_before text := rsvp_summary(p_inv.status, p_inv.rsvp -> 'selections');
begin
  if not v_decline then
    for r in select key, value from jsonb_each(coalesce(p_payload -> 'selections', '{}'::jsonb)) loop
      v_n := coalesce((r.value #>> '{}')::int, 0);
      continue when v_n = 0;
      if not (r.key = any (p_inv.eligible_event_ids)) then
        raise exception 'Un des événements choisis ne fait pas partie de votre invitation.' using errcode = 'P0001';
      end if;
      if v_n < 1 or v_n > p_inv.seats then
        raise exception 'Le nombre de participants doit être compris entre 1 et %.', p_inv.seats using errcode = 'P0001';
      end if;
      v_sel := v_sel || jsonb_build_object(r.key, v_n);
    end loop;
    if v_sel = '{}'::jsonb then
      raise exception 'Choisissez au moins un événement, ou déclinez l''invitation.' using errcode = 'P0001';
    end if;
    v_status := 'confirmed';
  else
    v_status := 'declined';
  end if;

  update invitations set
    status = v_status,
    rsvp = jsonb_build_object(
      'selections', v_sel,
      'companions', case when v_decline then '' else left(coalesce(p_payload ->> 'companions', ''), 500) end,
      'dietary',    case when v_decline then '' else left(coalesce(p_payload ->> 'dietary', ''), 300) end,
      'message',    left(coalesce(p_payload ->> 'message', ''), 1000),
      'updatedAt',  now(),
      'firstConfirmedAt', coalesce(p_inv.rsvp -> 'firstConfirmedAt', case when v_status = 'confirmed' then to_jsonb(now()) else 'null'::jsonb end))
  where id = p_inv.id;

  insert into rsvp_history(invitation_id, invitation_name, origin, before, after)
  values (p_inv.id, p_inv.name, p_origin, v_before, rsvp_summary(v_status, v_sel));
end $$;

-- ---------- API invité (appelée avec la clé anonyme) ----------
create or replace function public.get_invitation(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v invitations;
begin
  select * into v from invitations where token_hash = hash_token(p_token) and not revoked and not archived;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v.id, 'name', v.name, 'type', v.type, 'seats', v.seats, 'status', v.status, 'rsvp', v.rsvp,
    'deadline', config_value('rsvpDeadline'), 'locked', rsvp_locked(),
    'events', coalesce((select jsonb_agg(to_jsonb(e) order by e.sort) from events e where e.id = any (v.eligible_event_ids)), '[]'::jsonb),
    'myGiftIds', coalesce((select jsonb_agg(g.id) from gifts g where g.reserved_by = v.id and g.status = 'reserved'), '[]'::jsonb));
end $$;

create or replace function public.submit_rsvp(p_token text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v invitations;
begin
  select * into v from invitations where token_hash = hash_token(p_token) and not revoked and not archived for update;
  if not found then raise exception 'Ce lien d''invitation n''est pas valide ou a été révoqué.' using errcode = 'P0001'; end if;
  if rsvp_locked() then raise exception 'La date limite est dépassée : votre réponse ne peut plus être modifiée.' using errcode = 'P0001'; end if;
  perform _apply_rsvp(v, p_payload, 'invité');
  return get_invitation(p_token);
end $$;

create or replace function public.reserve_gift(p_token text, p_gift text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from invitations where token_hash = hash_token(p_token) and not revoked and not archived;
  if v_id is null then raise exception 'Ce lien d''invitation n''est pas valide ou a été révoqué.' using errcode = 'P0001'; end if;
  -- UPDATE conditionnel = opération atomique : deux invités simultanés → un seul gagne
  update gifts set status = 'reserved', reserved_by = v_id, reserved_at = now()
  where id = p_gift and status = 'available';
  if not found then raise exception 'Désolé, ce cadeau vient d''être réservé par un autre invité.' using errcode = 'P0001'; end if;
end $$;

create or replace function public.cancel_gift(p_token text, p_gift text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(config_value('guestCanCancelGift'), 'true') <> 'true' then
    raise exception 'L''annulation se fait auprès des mariés.' using errcode = 'P0001';
  end if;
  select id into v_id from invitations where token_hash = hash_token(p_token) and not revoked and not archived;
  update gifts set status = 'available', reserved_by = null, reserved_at = null
  where id = p_gift and reserved_by = v_id and status = 'reserved';
  if not found then raise exception 'Cette réservation ne vous appartient pas.' using errcode = 'P0001'; end if;
end $$;

-- ---------- API administrateur ----------
create or replace function public.admin_create_invitation(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_token text := new_token(); v_id uuid;
begin
  if not is_admin(true) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  insert into invitations(token_hash, name, email, phone, type, seats, eligible_event_ids, category, notes)
  values (hash_token(v_token), p ->> 'name', coalesce(p ->> 'email', ''), coalesce(p ->> 'phone', ''),
          coalesce(p ->> 'type', 'individual'), greatest(1, coalesce((p ->> 'seats')::int, 1)),
          coalesce(array(select jsonb_array_elements_text(p -> 'eligibleEventIds')), '{}'),
          coalesce(p ->> 'category', 'autre'), coalesce(p ->> 'notes', ''))
  returning id into v_id;
  insert into invitation_secrets values (v_id, v_token);
  perform log_audit('Invitation créée', p ->> 'name');
  return jsonb_build_object('id', v_id, 'token', v_token);
end $$;

create or replace function public.admin_regenerate_token(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_token text := new_token();
begin
  if not is_admin(true) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  update invitations set token_hash = hash_token(v_token), revoked = false where id = p_id;
  insert into invitation_secrets values (p_id, v_token) on conflict (invitation_id) do update set token = excluded.token;
  perform log_audit('Lien régénéré', p_id::text);
  return v_token;
end $$;

create or replace function public.admin_set_rsvp(p_id uuid, p_payload jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v invitations;
begin
  if not is_admin(true) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  select * into v from invitations where id = p_id for update;
  perform _apply_rsvp(v, p_payload, 'administrateur'); -- l'administrateur peut agir après l'échéance
  perform log_audit('RSVP modifié par un administrateur', v.name);
end $$;

-- ---------- Vues publiques ----------
create or replace view public.public_gifts as
  select id, name, description, image, quantity, shop_name, shop_address, city, country, maps_url, shop_url, status, sort
  from gifts;  -- reserved_by n'est jamais exposé

create or replace view public.public_events as
  select id, name, description, date, start_time, end_time, venue,
         case when address_guests_only then '' else address end as address,
         city, country, dress_code,
         case when address_guests_only then '' else maps_url end as maps_url,
         image, info, address_guests_only, sort
  from events;

-- ---------- Sécurité (RLS) ----------
alter table site_config enable row level security;
alter table moments enable row level security;
alter table events enable row level security;
alter table invitations enable row level security;
alter table invitation_secrets enable row level security;
alter table gifts enable row level security;
alter table photos enable row level security;
alter table rsvp_history enable row level security;
alter table admins enable row level security;
alter table audit_log enable row level security;

-- lecture publique du contenu
create policy "public read config"  on site_config for select using (true);
create policy "public read moments" on moments     for select using (true);
create policy "public read photos"  on photos      for select using (true);
-- écriture contenu : administrateurs
create policy "admin write config"  on site_config for all using (is_admin(true)) with check (is_admin(true));
create policy "admin write moments" on moments     for all using (is_admin(true)) with check (is_admin(true));
create policy "admin write photos"  on photos      for all using (is_admin(true)) with check (is_admin(true));
create policy "admin all events"    on events      for all using (is_admin(true)) with check (is_admin(true));
create policy "admin read events"   on events      for select using (is_admin());
create policy "admin all gifts"     on gifts       for all using (is_admin(true)) with check (is_admin(true));
create policy "admin read gifts"    on gifts       for select using (is_admin());
create policy "admin all invitations" on invitations for all using (is_admin(true)) with check (is_admin(true));
create policy "admin read invitations" on invitations for select using (is_admin());
create policy "admin read secrets"  on invitation_secrets for select using (is_admin());
create policy "admin read history"  on rsvp_history for select using (is_admin());
create policy "admin read audit"    on audit_log   for select using (is_admin());
create policy "admin read admins"   on admins      for select using (is_admin());
create policy "owner manage admins" on admins      for all using (exists (select 1 from admins a where a.user_id = auth.uid() and a.role = 'owner'));

grant select on public.public_gifts, public.public_events to anon, authenticated;
grant execute on function public.get_invitation(text), public.submit_rsvp(text, jsonb),
  public.reserve_gift(text, text), public.cancel_gift(text, text) to anon, authenticated;
revoke execute on function public._apply_rsvp(invitations, jsonb, text) from public, anon, authenticated;

-- ---------- Stockage des images ----------
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media admin write" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin(true));
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin(true));
