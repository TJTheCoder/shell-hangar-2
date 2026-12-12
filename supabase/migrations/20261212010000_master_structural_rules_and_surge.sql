-- Master prompt structural clarifications: revised Surge, AoE sharing, core repair reset, and Veil shutdown.
alter table public.shell_structure_state add column if not exists core_system_state jsonb;

update public.shell_action_catalog
set payload = jsonb_set(jsonb_set(jsonb_set(payload,'{costType}','"first_action"'::jsonb),'{description}','"Once per turn, gain 1 AP and deal 2d6 + 4d4 Force damage to the front face. Bypass shared temporary HP. If Hull is intact, apply its ordinary damage divisor; if Hull is destroyed, apply the Core double damage multiplier. Surge remains available with a destroyed Hull, but Guard blocks it during the restricted turn. No escalation, Heat, or rest reset."'::jsonb),'{damage}','{"expression":"2d6 + 4d4","type":"Force","target":"front_face","bypassTemporaryHp":true,"bypassHullMitigation":false,"wheelAdvance":false}'::jsonb)
where id='surge';

create or replace function public.shell_clear_gossamer_on_disk_destruction()
returns trigger language plpgsql set search_path=public as $$
begin
  if (new.structures->'disk'->>'ahp')::integer<=0 or (new.structures->'core'->>'ahp')::integer<=0 then new.gossamer_veil:=null; end if;
  return new;
end $$;

create or replace function public.shell_gossamer_activate(p_target_id text,p_distance_feet integer,p_save_succeeded boolean) returns jsonb language plpgsql security definer set search_path=public as $$
declare v public.shell_structure_state%rowtype; v_sensors integer:=100; v_shell_generation text;
begin
 select * into v from public.shell_structure_state where shell_id=1 for update;
 if not found then raise exception 'Shell structure state is missing'; end if;
 if (v.structures->'disk'->>'ahp')::integer<=0 then raise exception 'Gossamer Veil requires an intact Disk'; end if;
 if (v.structures->'core'->>'ahp')::integer<=0 then raise exception 'A destroyed Core cannot activate Gossamer Veil'; end if;
 if exists(select 1 from jsonb_array_elements(v.conditions) c where c->>'id'='suppressed') then raise exception 'Suppressed prevents Gossamer Veil'; end if;
 if v.gossamer_veil is not null then raise exception 'Gossamer Veil is already active'; end if;
 if p_target_id is null or length(trim(p_target_id))=0 or length(p_target_id)>120 or p_distance_feet<0 then raise exception 'Invalid target or distance'; end if;
 select generation into v_shell_generation from public.shells where id=1;
 if v_shell_generation is null then raise exception 'Shell not found'; end if;
 if p_distance_feet>v_sensors then raise exception 'Target is outside Sensors range'; end if;
 if p_save_succeeded then return jsonb_build_object('activated',false,'reason','Target succeeded on Charisma save','saveDc',10+case v_shell_generation when 'W' then 3 when 'X' then 5 when 'Y' then 9 else 11 end); end if;
 update public.shell_structure_state set gossamer_veil=jsonb_build_object('active',true,'sourceShellId',1,'targetId',trim(p_target_id),'sensorRadiusFeet',v_sensors,'targetDistanceFeet',p_distance_feet,'activatedAt',now()),updated_at=now() where shell_id=1 returning * into v;
 return jsonb_build_object('activated',true,'gossamerVeil',v.gossamer_veil);
end $$;

-- Any Core repair, including a maximum-AHP repair, resets only the selected Core System's first activation.
create or replace function public.shell_structure_repair(p_target text,p_external_assistance boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_state public.shell_structure_state%rowtype;
  v_cost integer;
  v_max_hp integer;
  v_conditions jsonb;
  v_core_hp integer;
  v_structures jsonb;
  v_core_state jsonb;
begin
  if p_target not in ('core','hull','left_arm','right_arm','back','legs','disk') then raise exception 'Invalid repair target'; end if;
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  v_core_hp:=(v_state.structures->'core'->>'ahp')::integer;
  v_conditions:=v_state.conditions;
  if (v_core_hp<=0 or exists(select 1 from jsonb_array_elements(v_conditions) c where c->>'id' in ('unconscious','stunned'))) and not coalesce(p_external_assistance,false) then raise exception 'A destroyed or incapacitated Shell cannot perform its own Repair; mark external assistance'; end if;
  v_cost:=case when (v_state.structures->p_target->>'ahp')::integer<=0 and p_target='core' then 4 when (v_state.structures->p_target->>'ahp')::integer<=0 then 2 else 1 end;
  if v_state.spares<v_cost then raise exception 'Not enough Spares'; end if;
  v_max_hp:=(v_state.structures->p_target->>'maxAHP')::integer;
  v_structures:=jsonb_set(v_state.structures,array[p_target,'ahp'],to_jsonb(v_max_hp),false);
  v_core_state:=v_state.core_system_state;
  if p_target='core' and v_core_state is not null then v_core_state:=jsonb_set(v_core_state,'{firstActivationExpended}','false'::jsonb,true); end if;
  update public.shell_structure_state set structures=v_structures,core_system_state=v_core_state,spares=v_state.spares-v_cost,updated_at=now() where shell_id=1 returning * into v_state;
  return to_jsonb(v_state)||jsonb_build_object('repair',jsonb_build_object('target',p_target,'spareCost',v_cost,'actionPointCost',2,'restoredAHP',v_max_hp,'coreFirstActivationReset',p_target='core'));
end $$;

-- Resolve area damage against one pre-event face snapshot. The caller supplies post-save damage.
create or replace function public.shell_structure_area_damage(p_faces jsonb,p_components jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v public.shell_structure_state%rowtype;
  v_face text; v_original text; v_target text; v_type text; v_raw integer; v_soak integer; v_share integer; v_n integer;
  v_total integer:=0; v_absorbed integer; v_barrier_left integer; v_non_hull_faces integer:=0; v_hull_divisor integer;
  v_occupants jsonb:='{}'::jsonb; v_post jsonb:='[]'::jsonb; v_alloc jsonb:='{}'::jsonb; v_group jsonb;
  v_structures jsonb; v_events jsonb; v_allocated integer; v_modifier integer; v_damage integer; v_old_hp integer; v_new_hp integer;
  v_dc integer; v_generation text; v_results jsonb:='[]'::jsonb; v_discarded integer:=0; v_by_type jsonb; c jsonb;
begin
  if jsonb_typeof(p_faces)<>'array' or jsonb_array_length(p_faces)<1 or jsonb_array_length(p_faces)>6 or jsonb_typeof(p_components)<>'array' or jsonb_array_length(p_components)<1 then raise exception 'Choose affected faces and damage components'; end if;
  if exists(select 1 from jsonb_array_elements_text(p_faces) f where f not in ('front','left','right','back','bottom','top')) or (select count(*) from jsonb_array_elements_text(p_faces))<>(select count(distinct value) from jsonb_array_elements_text(p_faces)) then raise exception 'Invalid or repeated affected face'; end if;
  select * into v from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  select generation into v_generation from public.shells where id=1;
  select case v_generation when 'W' then 13 when 'X' then 15 when 'Y' then 19 else 21 end into v_dc;
  v_n:=jsonb_array_length(p_faces);
  for v_face in select unnest(array['front','left','right','back','bottom','top']) loop
    v_original:=case v_face when 'front' then 'hull' when 'left' then 'left_arm' when 'right' then 'right_arm' when 'back' then 'back' when 'bottom' then 'legs' else 'disk' end;
    v_target:=case when (v.structures->v_original->>'ahp')::integer>0 then v_original when (v.structures->'hull'->>'ahp')::integer>0 then 'hull' else 'core' end;
    v_occupants:=jsonb_set(v_occupants,array[v_face],to_jsonb(v_target),true);
    if v_target='core' then null; elsif v_target<>'hull' then v_non_hull_faces:=v_non_hull_faces+1; end if;
  end loop;
  v_hull_divisor:=1+v_non_hull_faces;
  for c in select value from jsonb_array_elements(p_components) loop
    v_type:=c->>'damageType'; v_raw:=(c->>'amount')::integer;
    if v_type not in ('Acid','Bludgeoning','Cold','Fire','Force','Lightning','Necrotic','Piercing','Poison','Psychic','Radiant','Slashing','Thunder') or v_raw<0 then raise exception 'Invalid damage component'; end if;
    v_total:=v_total+v_raw;
  end loop;
  v_absorbed:=least(v.temporary_hp,v_total); v_barrier_left:=v_absorbed;
  for c in select value from jsonb_array_elements(p_components) loop
    v_type:=c->>'damageType'; v_raw:=(c->>'amount')::integer; v_soak:=least(v_raw,v_barrier_left); v_barrier_left:=v_barrier_left-v_soak;
    v_post:=v_post||jsonb_build_array(jsonb_build_object('damageType',v_type,'amount',v_raw-v_soak));
    v_discarded:=v_discarded+((v_raw-v_soak)%v_n);
  end loop;
  for v_face in select jsonb_array_elements_text(p_faces) loop
    v_target:=v_occupants->>v_face;
    v_group:=coalesce(v_alloc->v_target,jsonb_build_object('allocatedDamage',0,'faces','[]'::jsonb,'byDamageType','{}'::jsonb));
    v_group:=jsonb_set(v_group,'{faces}',(v_group->'faces')||jsonb_build_array(v_face),true);
    for c in select value from jsonb_array_elements(v_post) loop
      v_type:=c->>'damageType'; v_share:=floor((c->>'amount')::numeric/v_n)::integer;
      v_group:=jsonb_set(v_group,'{allocatedDamage}',to_jsonb((v_group->>'allocatedDamage')::integer+v_share),true);
      v_group:=jsonb_set(v_group,array['byDamageType',v_type],to_jsonb(coalesce((v_group->'byDamageType'->>v_type)::integer,0)+v_share),true);
    end loop;
    v_alloc:=jsonb_set(v_alloc,array[v_target],v_group,true);
  end loop;
  v_structures:=v.structures; v_events:=v.explosion_events;
  for v_target in select key from jsonb_each(v_alloc) loop
    v_group:=v_alloc->v_target; v_allocated:=(v_group->>'allocatedDamage')::integer;
    v_modifier:=case v_target when 'hull' then v_hull_divisor when 'core' then 2 else 1 end;
    v_damage:=case v_target when 'hull' then floor(v_allocated::numeric/v_hull_divisor)::integer when 'core' then v_allocated*2 else v_allocated end;
    v_old_hp:=(v_structures->v_target->>'ahp')::integer; v_new_hp:=greatest(0,v_old_hp-v_damage);
    v_structures:=jsonb_set(v_structures,array[v_target,'ahp'],to_jsonb(v_new_hp),false);
    v_results:=v_results||jsonb_build_array(jsonb_build_object('target',v_target,'faces',v_group->'faces','byDamageType',v_group->'byDamageType','allocatedDamage',v_allocated,'structuralModifier',v_modifier,'structuralDamage',v_damage,'oldAHP',v_old_hp,'resultingAHP',v_new_hp));
    if v_target='core' and v_old_hp>0 and v_new_hp=0 then
      v_events:=v_events||jsonb_build_array(jsonb_build_object('eventId',gen_random_uuid()::text,'triggeredAt',now(),'resolveWhen','end_of_next_turn','status','pending_resolution','sourceProfile',jsonb_build_object('area','Burst 2','damage','4d6 Explosive','save','Agility','success','half damage'),'convertedProfile',jsonb_build_object('area','20 ft burst','damage','8d6 Force','save','Agility (Dexterity)','dc',v_dc,'success','half damage, rounded down'),'consequences',jsonb_build_array('Core destruction shuts down the Shell; a pilot is subject to the explosion but is not killed by Core destruction alone.')));
    end if;
  end loop;
  update public.shell_structure_state set structures=v_structures,temporary_hp=v.temporary_hp-v_absorbed,explosion_events=v_events,updated_at=now() where shell_id=1 returning * into v;
  return to_jsonb(v)||jsonb_build_object('areaResolution',jsonb_build_object('savingThrowCount',1,'damageWasAfterSave',true,'affectedFaces',p_faces,'preEventOccupants',v_occupants,'incomingDamage',v_total,'temporaryHpAbsorbed',v_absorbed,'temporaryHpRemaining',v.temporary_hp,'discardedByRounding',v_discarded,'damageResults',v_results));
end $$;
revoke all on function public.shell_structure_area_damage(jsonb,jsonb) from public;
grant execute on function public.shell_structure_area_damage(jsonb,jsonb) to anon,authenticated;

-- Core repair is the sole reset for a Core System's first-exposure effect.
create or replace function public.shell_reset_core_effect_on_repair()
returns trigger language plpgsql set search_path=public as $$
begin
  if (new.structures->'core'->>'ahp')::integer>(old.structures->'core'->>'ahp')::integer and new.core_system_state is not null then
    new.core_system_state:=jsonb_set(new.core_system_state,'{firstActivationExpended}','false'::jsonb,true);
  end if;
  return new;
end $$;
drop trigger if exists shell_reset_core_effect_on_repair on public.shell_structure_state;
create trigger shell_reset_core_effect_on_repair before update of structures on public.shell_structure_state
for each row execute function public.shell_reset_core_effect_on_repair();

-- Prevent duplicates only for Unique weapons; ordinary duplicate weapons remain valid.
create or replace function public.shell_reject_duplicate_unique_weapon()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_unique boolean;
begin
  select exists(select 1 from public.shell_weapon_catalog c, lateral jsonb_array_elements(c.details->'profiles') p, lateral jsonb_array_elements(p->'tags') t where c.weapon_id=new.weapon_id and t->>'id'='tg_unique') into v_unique;
  if v_unique and exists(select 1 from public.shell_equipment e where e.shell_id=new.shell_id and e.weapon_id=new.weapon_id and e.id<>new.id) then raise exception 'Unique equipment may only be installed once'; end if;
  return new;
end $$;
drop trigger if exists shell_unique_weapon_install on public.shell_equipment;
drop trigger if exists shell_unique_weapon_update on public.shell_equipment;
create trigger shell_unique_weapon_install before insert on public.shell_equipment
for each row execute function public.shell_reject_duplicate_unique_weapon();
create trigger shell_unique_weapon_update before update of weapon_id,shell_id on public.shell_equipment
for each row execute function public.shell_reject_duplicate_unique_weapon();
