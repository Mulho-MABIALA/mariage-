-- =====================================================================
--  003 — Numéro de table + album « Photos du mariage » à télécharger
--  À exécuter après 001_schema.sql (et 002_seed.sql si utilisé).
-- =====================================================================

-- ---------- Numéro de table ----------
alter table public.invitations add column if not exists table_number text not null default '';

create or replace function public.admin_create_invitation(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_token text := new_token(); v_id uuid;
begin
  if not is_admin(true) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  insert into invitations(token_hash, name, email, phone, type, seats, eligible_event_ids, category, notes, table_number)
  values (hash_token(v_token), p ->> 'name', coalesce(p ->> 'email', ''), coalesce(p ->> 'phone', ''),
          coalesce(p ->> 'type', 'individual'), greatest(1, coalesce((p ->> 'seats')::int, 1)),
          coalesce(array(select jsonb_array_elements_text(p -> 'eligibleEventIds')), '{}'),
          coalesce(p ->> 'category', 'autre'), coalesce(p ->> 'notes', ''), left(trim(coalesce(p ->> 'tableNumber', '')), 40))
  returning id into v_id;
  insert into invitation_secrets values (v_id, v_token);
  perform log_audit('Invitation créée', p ->> 'name');
  return jsonb_build_object('id', v_id, 'token', v_token);
end $$;

create or replace function public.get_invitation(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v invitations;
begin
  select * into v from invitations where token_hash = hash_token(p_token) and not revoked and not archived;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v.id, 'name', v.name, 'type', v.type, 'seats', v.seats, 'status', v.status, 'rsvp', v.rsvp,
    'tableNumber', v.table_number,
    'deadline', config_value('rsvpDeadline'), 'locked', rsvp_locked(),
    'events', coalesce((select jsonb_agg(to_jsonb(e) order by e.sort) from events e where e.id = any (v.eligible_event_ids)), '[]'::jsonb),
    'myGiftIds', coalesce((select jsonb_agg(g.id) from gifts g where g.reserved_by = v.id and g.status = 'reserved'), '[]'::jsonb));
end $$;

-- ---------- Album à télécharger ----------
create table if not exists public.shared_photos (
  id text primary key, src text not null, alt text not null default '', sort int not null default 0
);
alter table public.shared_photos enable row level security;
-- pas de lecture publique directe : l'accès passe par get_shared_album (vérifie ouverture + invitation)
create policy "admin read shared"  on shared_photos for select using (is_admin());
create policy "admin write shared" on shared_photos for all using (is_admin(true)) with check (is_admin(true));

create or replace function public.get_shared_album(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(config_value('photosOpen'), 'false') <> 'true' then
    return jsonb_build_object('status', 'closed', 'photos', '[]'::jsonb);
  end if;
  if coalesce(config_value('photosGuestsOnly'), 'true') = 'true' and not exists (
    select 1 from invitations where token_hash = hash_token(coalesce(p_token, '')) and not revoked and not archived) then
    return jsonb_build_object('status', 'guests-only', 'photos', '[]'::jsonb);
  end if;
  return jsonb_build_object('status', 'ok', 'photos',
    coalesce((select jsonb_agg(jsonb_build_object('id', id, 'src', src, 'alt', alt, 'sort', sort) order by sort) from shared_photos), '[]'::jsonb));
end $$;

grant execute on function public.get_shared_album(text) to anon, authenticated;

-- Remarque : les fichiers sont dans le bucket public « media » sous des noms aléatoires
-- (impossibles à deviner). La liste n'est donnée qu'aux invités autorisés.
