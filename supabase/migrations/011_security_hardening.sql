-- 011_security_hardening.sql
-- Endurecimiento de seguridad y consistencia en Supabase (idempotente).
-- Ejecutar en el SQL Editor de Supabase:
--   1. Corrige list_friendships() para usar LEFT JOIN + COALESCE y validar auth.uid().
--   2. Revoca el RPC no utilizado search_players(text) para evitar enumeración de usuarios.
--   3. Agrega restricciones CHECK a nivel tabla en profiles y feedback.

-- 1. Corregir list_friendships() (regresión de INNER JOIN en 010)
drop function if exists public.list_friendships();

create function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  jersey_number text,
  status text,
  incoming boolean
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
begin
  if auth.uid() is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  return query
  select
    f.id,
    case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end,
    coalesce(nullif(btrim(p.display_name), ''), 'Sin nombre'),
    coalesce(p.jersey_number, ''),
    f.status,
    (f.addressee_id = auth.uid() and f.status = 'pending')
  from public.friendships f
  left join public.profiles p
    on p.id = case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end
  where f.requester_id = auth.uid()
     or f.addressee_id = auth.uid()
  order by f.status desc, coalesce(nullif(btrim(p.display_name), ''), 'Sin nombre');
end;
$$;

revoke all on function public.list_friendships() from public;
grant execute on function public.list_friendships() to authenticated;

-- 2. Revocar RPC de búsqueda global no usado por la app (evita enumeración de nombres/UUIDs)
do $$
begin
  if to_regprocedure('public.search_players(text)') is not null then
    execute 'revoke all on function public.search_players(text) from public';
    execute 'revoke all on function public.search_players(text) from authenticated';
  end if;
end
$$;

-- 3. Restricciones a nivel tabla en profiles (respaldan las validaciones de update_my_profile)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_display_name_len_chk'
  ) then
    alter table public.profiles
      add constraint profiles_display_name_len_chk
      check (
        display_name is null
        or (char_length(btrim(display_name)) between 3 and 20)
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_jersey_number_chk'
  ) then
    alter table public.profiles
      add constraint profiles_jersey_number_chk
      check (
        jersey_number is null
        or jersey_number = ''
        or jersey_number ~ '^([1-9]|[1-9][0-9])$'
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_saved_rivals_cap_chk'
  ) then
    alter table public.profiles
      add constraint profiles_saved_rivals_cap_chk
      check (
        saved_rivals is null
        or cardinality(saved_rivals) <= 200
      ) not valid;
  end if;
end
$$;

-- 4. Restricciones a nivel tabla en feedback (límite de largo y categorías válidas)
do $$
begin
  if to_regclass('public.feedback') is not null then
    if not exists (
      select 1 from pg_constraint where conname = 'feedback_message_len_chk'
    ) then
      alter table public.feedback
        add constraint feedback_message_len_chk
        check (char_length(btrim(message)) between 1 and 1000) not valid;
    end if;

    if not exists (
      select 1 from pg_constraint where conname = 'feedback_kind_chk'
    ) then
      alter table public.feedback
        add constraint feedback_kind_chk
        check (kind in ('ui', 'stats', 'viz', 'achievement')) not valid;
    end if;
  end if;
end
$$;
