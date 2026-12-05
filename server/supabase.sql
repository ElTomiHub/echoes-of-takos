create table public.takos_accounts (
  id uuid primary key default gen_random_uuid(),
  login text unique not null check (login ~ '^[a-z0-9_-]{3,24}$'),
  username text not null check (lower(username) = login),
  salt text not null,
  secret text not null,
  progress jsonb not null default '{}'::jsonb,
  revision integer not null default 0 check (revision >= 0)
);

create table public.takos_sessions (
  token text primary key,
  account_id uuid not null references public.takos_accounts (id) on delete cascade,
  expires timestamptz not null
);
create index takos_sessions_account on public.takos_sessions (account_id);
create index takos_sessions_expires on public.takos_sessions (expires);

create table public.takos_auth_attempts (
  key text not null,
  bucket bigint not null,
  attempts integer not null default 1,
  primary key (key, bucket)
);
create index takos_auth_attempts_bucket on public.takos_auth_attempts (bucket);

alter table public.takos_accounts enable row level security;
alter table public.takos_sessions enable row level security;
alter table public.takos_auth_attempts enable row level security;
revoke all on public.takos_accounts, public.takos_sessions, public.takos_auth_attempts from public, anon, authenticated;
grant select, insert, update on public.takos_accounts to service_role;
grant select, insert, delete on public.takos_sessions to service_role;
grant select, insert, update, delete on public.takos_auth_attempts to service_role;

create function public.takos_allow_auth(peer_key text, login_key text)
returns boolean language plpgsql set search_path = '' as $$
declare
  period bigint := floor(extract(epoch from now()) / 900);
  peer_count integer;
  login_count integer;
begin
  delete from public.takos_auth_attempts where bucket < period;
  delete from public.takos_sessions where expires <= now();
  insert into public.takos_auth_attempts as rate (key, bucket)
  values ('peer:' || peer_key, period)
  on conflict (key, bucket) do update set attempts = least(rate.attempts + 1, 31)
  returning attempts into peer_count;
  if peer_count > 30 then return false; end if;
  insert into public.takos_auth_attempts as rate (key, bucket)
  values ('login:' || login_key, period)
  on conflict (key, bucket) do update set attempts = least(rate.attempts + 1, 11)
  returning attempts into login_count;
  return login_count <= 10;
end;
$$;
revoke execute on function public.takos_allow_auth(text, text) from public, anon, authenticated;
grant execute on function public.takos_allow_auth(text, text) to service_role;
