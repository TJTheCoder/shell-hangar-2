-- Shared public Shell instance.
-- A single persistent row (id = 1) that all visitors can read and modify.
-- Only SELECT/UPDATE on that row is exposed; no INSERT, UPDATE, or DELETE
-- of other rows is possible through PostgREST.

create table public.shells (
  id integer primary key check (id = 1),
  name text not null check (char_length(name) between 1 and 100),
  generation text not null check (generation in ('W', 'X', 'Y', 'Z')),
  updated_at timestamptz not null default now()
);

comment on table public.shells is
  'Single shared public Shell. Exactly one row (id = 1) may exist.';
comment on column public.shells.name is
  'Custom Shell name chosen by visitors (default: Unnamed Shell).';
comment on column public.shells.generation is
  'Shell generation: W, X, Y, or Z. Drives derived statistics.';

insert into public.shells (id, name, generation)
values (1, 'Unnamed Shell', 'W');

-- Keep updated_at current on every modification.
create or replace function public.shells_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger shells_updated_at
before update on public.shells
for each row
execute function public.shells_set_updated_at();

-- Restrict privileges: the public-facing roles may only read and
-- modify the shared row. No inserts, deletes, or schema tricks.
revoke all on table public.shells from anon, authenticated;
grant select, update on table public.shells to anon, authenticated;
revoke insert, delete on table public.shells from anon, authenticated;

-- Defense in depth: even with grants, RLS limits access to row 1.
alter table public.shells enable row level security;

create policy "shared shell: read" on public.shells
  for select to anon, authenticated
  using (id = 1);

create policy "shared shell: update" on public.shells
  for update to anon, authenticated
  using (id = 1)
  with check (id = 1);

-- No insert / delete policies are created, so those operations
-- are denied by default for anon and authenticated.
