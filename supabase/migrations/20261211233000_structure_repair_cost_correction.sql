-- Repairing an intact Core is the ordinary intact-structure repair (1 Spare).
-- The 4-Spare cost and external-assistance requirement apply when a Shell is shut down by Core destruction.
create or replace function public.shell_structure_repair(p_target text,p_external_assistance boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_state public.shell_structure_state%rowtype;
  v_cost integer;
  v_max_hp integer;
  v_conditions jsonb;
  v_core_hp integer;
  v_structures jsonb;
begin
  if p_target not in ('core','hull','left_arm','right_arm','back','legs','disk') then raise exception 'Invalid repair target'; end if;
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  v_core_hp:=(v_state.structures->'core'->>'ahp')::integer;
  v_conditions:=v_state.conditions;
  if (v_core_hp<=0 or exists(select 1 from jsonb_array_elements(v_conditions) c where c->>'id' in ('unconscious','stunned'))) and not coalesce(p_external_assistance,false) then
    raise exception 'A destroyed or unconscious Shell cannot perform its own Repair; mark external assistance';
  end if;
  v_cost:=case when (v_state.structures->p_target->>'ahp')::integer<=0 and p_target='core' then 4 when (v_state.structures->p_target->>'ahp')::integer<=0 then 2 else 1 end;
  if v_state.spares<v_cost then raise exception 'Not enough Spares'; end if;
  v_max_hp:=(v_state.structures->p_target->>'maxAHP')::integer;
  v_structures:=jsonb_set(v_state.structures,array[p_target,'ahp'],to_jsonb(v_max_hp),false);
  update public.shell_structure_state set structures=v_structures,spares=v_state.spares-v_cost,updated_at=now() where shell_id=1 returning * into v_state;
  return to_jsonb(v_state)||jsonb_build_object('repair',jsonb_build_object('target',p_target,'spareCost',v_cost,'actionPointCost',2,'restoredAHP',v_max_hp,'pendingExplosionEventsRemainScheduled',jsonb_array_length(v_state.explosion_events)>0));
end $$;

revoke all on function public.shell_structure_repair(text,boolean) from public;
grant execute on function public.shell_structure_repair(text,boolean) to anon,authenticated;

create or replace function public.shell_structure_state_configure(p_temporary_hp integer default null,p_conditions jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_state public.shell_structure_state%rowtype;
begin
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  if p_temporary_hp is not null and p_temporary_hp<0 then raise exception 'Temporary HP cannot be negative'; end if;
  if p_conditions is not null then
    if jsonb_typeof(p_conditions)<>'array' then raise exception 'Conditions must be a list'; end if;
    if exists(select 1 from jsonb_array_elements(p_conditions) c where coalesce(c->>'id','') not in ('impaired','shredded','suppressed','slowed','immobilized','stunned','unconscious','prone','grappled','invisible','hidden','ethereal') or jsonb_typeof(c->'duration')<>'string' or length(c->>'duration')>200) then
      raise exception 'Invalid Shell condition';
    end if;
  end if;
  update public.shell_structure_state set temporary_hp=coalesce(p_temporary_hp,temporary_hp),conditions=coalesce(p_conditions,conditions),updated_at=now() where shell_id=1 returning * into v_state;
  return to_jsonb(v_state);
end $$;
revoke all on function public.shell_structure_state_configure(integer,jsonb) from public;
grant execute on function public.shell_structure_state_configure(integer,jsonb) to anon,authenticated;
