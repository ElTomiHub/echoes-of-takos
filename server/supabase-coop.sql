create table public.takos_coop_rooms (
  code text primary key check (code ~ '^[0-9a-f]{14}$'),
  revision integer not null default 0 check (revision >= 0),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  members text[] not null check (cardinality(members) between 1 and 3),
  updated_at timestamptz not null default now()
);

create index takos_coop_rooms_members on public.takos_coop_rooms using gin (members);
create index takos_coop_rooms_updated_at on public.takos_coop_rooms (updated_at desc);

alter table public.takos_coop_rooms enable row level security;
revoke all on public.takos_coop_rooms from public, anon, authenticated;
grant select, insert, update on public.takos_coop_rooms to service_role;
