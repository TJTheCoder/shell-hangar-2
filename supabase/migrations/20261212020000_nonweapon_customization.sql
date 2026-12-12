alter table public.shells
  add column if not exists customization jsonb not null default '{"standardSystems":[],"frameSpecs":[],"coreSystemId":null}'::jsonb;

alter table public.shells
  drop constraint if exists shells_customization_shape_check;
alter table public.shells
  add constraint shells_customization_shape_check check (
    jsonb_typeof(customization) = 'object'
    and jsonb_typeof(customization->'standardSystems') = 'array'
    and jsonb_typeof(customization->'frameSpecs') = 'array'
    and (customization->'coreSystemId' = 'null'::jsonb or jsonb_typeof(customization->'coreSystemId') = 'string')
  );

comment on column public.shells.customization is 'Selected converted Standard Systems, Frame Specs, and Core System; source IDs are retained.';

create or replace function public.shell_customization_save(p_customization jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_core text;
begin
  if jsonb_typeof(p_customization)<>'object'
    or jsonb_typeof(p_customization->'standardSystems')<>'array'
    or jsonb_typeof(p_customization->'frameSpecs')<>'array'
    or jsonb_array_length(p_customization->'frameSpecs')>4
    or (p_customization->'coreSystemId'<>'null'::jsonb and jsonb_typeof(p_customization->'coreSystemId')<>'string') then
    raise exception 'Invalid Shell customization';
  end if;
  update public.shells set customization=p_customization,updated_at=now() where id=1 returning customization->>'coreSystemId' into v_core;
  if not found then raise exception 'Shell not found'; end if;
  update public.shell_structure_state
    set core_system_state=case when v_core is null then null else jsonb_build_object('id',v_core,'firstActivationExpended',false) end,
        updated_at=now()
    where shell_id=1;
  return p_customization;
end $$;

revoke all on function public.shell_customization_save(jsonb) from public;
grant execute on function public.shell_customization_save(jsonb) to anon,authenticated;
