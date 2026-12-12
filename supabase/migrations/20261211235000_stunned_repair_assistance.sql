-- Stunned Shells cannot take the 2 AP Repair action; an external repairer is required.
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
    raise exception 'A destroyed, unconscious, or stunned Shell cannot perform its own Repair; mark external assistance';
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
