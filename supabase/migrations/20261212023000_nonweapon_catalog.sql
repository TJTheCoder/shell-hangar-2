create table if not exists public.shell_nonweapon_catalog (
  id text primary key,
  kind text not null check (kind in ('standard-system','frame-spec','core-system') or kind='deployable'),
  name text,
  original_name text not null,
  source_owner_id text,
  sp_cost integer not null default 0 check (sp_cost >= 0),
  details jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists shell_nonweapon_catalog_kind_name_idx
  on public.shell_nonweapon_catalog(kind, original_name);

alter table public.shell_nonweapon_catalog enable row level security;
drop policy if exists "converted nonweapon catalog is readable" on public.shell_nonweapon_catalog;
create policy "converted nonweapon catalog is readable" on public.shell_nonweapon_catalog for select to anon,authenticated using (true);
revoke all on public.shell_nonweapon_catalog from anon,authenticated;
grant select on public.shell_nonweapon_catalog to anon,authenticated;
