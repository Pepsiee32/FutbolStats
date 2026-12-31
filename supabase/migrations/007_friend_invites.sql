-- Invitar por email y por link.
-- Ejecutar en el SQL Editor después de 006_friends.sql.
-- El link, al abrirlo con la sesión iniciada, acepta la amistad.
-- No devuelve partidos ni notas.

create table if not exists public.friend_invites (
  inviter_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);

alter table public.friend_invites enable row level security;

create or replace function public.send_friend_request_by_email(p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(p_email, '')));
  v_target uuid;
  v_id uuid;
  v_requester uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El email no es válido';
  end if;

  select u.id
    into v_target
  from auth.users u
  where lower(u.email) = v_email;

  if v_target is null then
    raise exception 'No hay una cuenta con ese email';
  end if;
  if v_target = v_uid then
    raise exception 'No podés agregarte a vos mismo';
  end if;

  select f.id, f.requester_id, f.status
    into v_id, v_requester, v_status
  from public.friendships f
  where least(f.requester_id, f.addressee_id) = least(v_uid, v_target)
    and greatest(f.requester_id, f.addressee_id) = greatest(v_uid, v_target);

  if v_id is not null and v_status = 'accepted' then
    raise exception 'Ya son amigos';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = v_uid then
    raise exception 'Ya enviaste esa solicitud';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = v_target then
    update public.friendships
      set status = 'accepted'
      where id = v_id;
    return v_id;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_uid, v_target, 'pending')
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'Ya existe una solicitud entre ustedes';
end;
$$;

create or replace function public.create_friend_link()
returns text
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  select token into v_token
  from public.friend_invites
  where inviter_id = v_uid;

  if v_token is not null then
    return v_token;
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into public.friend_invites (inviter_id, token)
  values (v_uid, v_token);

  return v_token;
end;
$$;

create or replace function public.accept_friend_link(p_token text)
returns text
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_inviter uuid;
  v_name text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    raise exception 'El link no es válido';
  end if;

  select inviter_id into v_inviter
  from public.friend_invites
  where token = trim(p_token);

  if v_inviter is null then
    raise exception 'El link no es válido';
  end if;
  if v_inviter = v_uid then
    raise exception 'Es tu propio link';
  end if;

  select coalesce(display_name, 'Tu amigo')
    into v_name
  from public.profiles
  where id = v_inviter;

  v_name := coalesce(v_name, 'Tu amigo');

  select id into v_id
  from public.friendships
  where least(requester_id, addressee_id) = least(v_uid, v_inviter)
    and greatest(requester_id, addressee_id) = greatest(v_uid, v_inviter);

  if v_id is null then
    insert into public.friendships (requester_id, addressee_id, status)
    values (v_inviter, v_uid, 'accepted');
  else
    update public.friendships
      set status = 'accepted'
      where id = v_id;
  end if;

  return v_name;
exception
  when unique_violation then
    return coalesce(v_name, 'Tu amigo');
end;
$$;

create or replace function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  status text,
  incoming boolean
)
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select
    f.id,
    case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end,
    coalesce(p.display_name, 'Sin nombre'),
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
  order by f.status desc, coalesce(p.display_name, 'Sin nombre');
$$;

revoke all on function public.send_friend_request_by_email(text) from public;
revoke all on function public.create_friend_link() from public;
revoke all on function public.accept_friend_link(text) from public;
revoke all on function public.list_friendships() from public;

grant execute on function public.send_friend_request_by_email(text) to authenticated;
grant execute on function public.create_friend_link() to authenticated;
grant execute on function public.accept_friend_link(text) to authenticated;
grant execute on function public.list_friendships() to authenticated;
