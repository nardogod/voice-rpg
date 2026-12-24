-- Accounts of Voice RPG: a name, a password and the whole save. Safe to run again.
-- Nobody reaches the tables from outside: only the functions below, with the public key.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.voice_accounts (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  pass text not null,
  data jsonb not null,
  rev bigint not null default 1,
  active uuid,
  fails int not null default 0,
  wait_until timestamptz,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now()
);
-- One row for each device that came in. Only the digest of the token is kept.
create table if not exists public.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  account uuid not null references public.voice_accounts (id) on delete cascade,
  token text not null unique,
  used_at timestamptz not null default now()
);
alter table public.voice_accounts enable row level security;
alter table public.voice_sessions enable row level security;
revoke all on public.voice_accounts, public.voice_sessions from public, anon, authenticated;

create or replace function public.voice_key(p_name text) returns text
language sql immutable set search_path = '' as $$ select lower(regexp_replace(trim(p_name), '\s+', ' ', 'g')) $$;

create or replace function public.voice_digest(p_token text) returns text
language sql immutable set search_path = '' as $$ select encode(extensions.digest(p_token, 'sha256'), 'hex') $$;

create or replace function public.voice_big(p_data jsonb) returns boolean
language sql immutable set search_path = '' as $$ select p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 400000 $$;

/* A new device: it becomes the active one, and the oldest beyond ten are forgotten. */
create or replace function public.voice_session(p_account uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(24), 'hex'); v_id uuid;
begin
  insert into public.voice_sessions (account, token) values (p_account, public.voice_digest(v_token)) returning id into v_id;
  update public.voice_accounts set active = v_id where id = p_account;
  delete from public.voice_sessions where account = p_account and id not in
    (select id from public.voice_sessions where account = p_account order by used_at desc, (id = v_id) desc limit 10);
  return v_token;
end $$;

create or replace function public.voice_create(p_name text, p_pass text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if length(public.voice_key(p_name)) not between 3 and 24 then return '{"error":"name"}'; end if;
  if length(p_pass) not between 4 and 72 then return '{"error":"pass"}'; end if;
  if public.voice_big(p_data) then return '{"error":"big"}'; end if;
  if (select count(*) from public.voice_accounts where created_at > now() - interval '1 hour') >= 40 then return '{"error":"wait"}'; end if;
  insert into public.voice_accounts (key, name, pass, data)
    values (public.voice_key(p_name), trim(p_name), extensions.crypt(p_pass, extensions.gen_salt('bf', 8)), p_data)
    on conflict (key) do nothing returning id into v_id;
  if v_id is null then return '{"error":"taken"}'; end if;
  return jsonb_build_object('token', public.voice_session(v_id), 'rev', 1, 'name', trim(p_name));
end $$;

create or replace function public.voice_enter(p_name text, p_pass text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.voice_accounts;
begin
  select * into v from public.voice_accounts where key = public.voice_key(p_name) for update;
  if v.id is null then return '{"error":"unknown"}'; end if;
  if v.wait_until > now() then return '{"error":"wait"}'; end if;
  if v.pass <> extensions.crypt(left(p_pass, 72), v.pass) then
    -- Five wrong tries in a row close the door for two minutes.
    update public.voice_accounts set fails = case when fails >= 4 then 0 else fails + 1 end,
      wait_until = case when fails >= 4 then now() + interval '2 minutes' end where id = v.id;
    return '{"error":"wrong"}';
  end if;
  update public.voice_accounts set fails = 0, wait_until = null where id = v.id;
  return jsonb_build_object('token', public.voice_session(v.id), 'rev', v.rev, 'name', v.name, 'data', v.data);
end $$;

/* A device that already came in: opening makes it the active one. */
create or replace function public.voice_open(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_session public.voice_sessions; v public.voice_accounts;
begin
  update public.voice_sessions set used_at = now() where token = public.voice_digest(p_token) returning * into v_session;
  if v_session.id is null then return '{"error":"gone"}'; end if;
  update public.voice_accounts set active = v_session.id where id = v_session.account returning * into v;
  return jsonb_build_object('rev', v.rev, 'name', v.name, 'data', v.data);
end $$;

/* Only the active device writes, so an old screen never erases newer progress. Without data it only asks. */
create or replace function public.voice_save(p_token text, p_data jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_session public.voice_sessions; v public.voice_accounts;
begin
  select * into v_session from public.voice_sessions where token = public.voice_digest(p_token);
  if v_session.id is null then return '{"error":"gone"}'; end if;
  select * into v from public.voice_accounts where id = v_session.account for update;
  if v.active is distinct from v_session.id then return '{"error":"elsewhere"}'; end if;
  if p_data is null then return jsonb_build_object('rev', v.rev); end if;
  if public.voice_big(p_data) then return '{"error":"big"}'; end if;
  update public.voice_accounts set data = p_data, rev = rev + 1, saved_at = now() where id = v.id returning rev into v.rev;
  return jsonb_build_object('rev', v.rev);
end $$;

create or replace function public.voice_leave(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.voice_sessions where token = public.voice_digest(p_token);
  return '{}';
end $$;

/* For the owner of the game, in the SQL editor, when a friend forgets: select voice_reset('Nardo', 'new password'); */
create or replace function public.voice_reset(p_name text, p_pass text) returns text
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  update public.voice_accounts set pass = extensions.crypt(p_pass, extensions.gen_salt('bf', 8)), fails = 0, wait_until = null, active = null
    where key = public.voice_key(p_name) returning id into v_id;
  delete from public.voice_sessions where account = v_id;
  return case when v_id is null then 'no such account' else 'done' end;
end $$;

revoke execute on function public.voice_key(text), public.voice_digest(text), public.voice_big(jsonb), public.voice_session(uuid),
  public.voice_reset(text, text), public.voice_create(text, text, jsonb), public.voice_enter(text, text), public.voice_open(text),
  public.voice_save(text, jsonb), public.voice_leave(text) from public, anon, authenticated;
grant execute on function public.voice_create(text, text, jsonb), public.voice_enter(text, text), public.voice_open(text),
  public.voice_save(text, jsonb), public.voice_leave(text) to anon;
