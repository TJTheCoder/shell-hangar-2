-- Seven shared structures, face exposure, whole-Shell conditions, shared temporary HP, and repairs.
-- Existing equipment is retained; legacy leg mounts are merged onto the unified Legs structure.

alter table public.shell_equipment drop constraint if exists shell_equipment_structure_check;
update public.shell_equipment set structure = 'legs' where structure in ('left_leg', 'right_leg');
alter table public.shell_equipment add constraint shell_equipment_structure_check
  check (structure in ('left_arm','right_arm','back','legs','disk'));

create table public.shell_structure_state (
  shell_id integer primary key default 1 references public.shells(id) on delete cascade,
  structures jsonb not null,
  temporary_hp integer not null default 0 check (temporary_hp >= 0),
  spares integer not null check (spares >= 0),
  max_spares integer not null check (max_spares >= 0),
  conditions jsonb not null default '[]'::jsonb check (jsonb_typeof(conditions) = 'array'),
  explosion_events jsonb not null default '[]'::jsonb check (jsonb_typeof(explosion_events) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.shell_structure_state enable row level security;
revoke all on public.shell_structure_state from anon, authenticated;
grant select on public.shell_structure_state to anon, authenticated;
create policy "shared structure state is readable" on public.shell_structure_state
  for select to anon, authenticated using (shell_id = 1);

insert into public.shell_structure_state(shell_id, structures, temporary_hp, spares, max_spares)
select 1,
  jsonb_build_object(
    'core',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'hull',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'left_arm',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'right_arm',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'back',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'legs',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer),
    'disk',jsonb_build_object('ahp',10+2*hull+ceil(license_level::numeric/2)::integer,'maxAHP',10+2*hull+ceil(license_level::numeric/2)::integer)
  ), 0, 5+floor(hull::numeric/2)::integer, 5+floor(hull::numeric/2)::integer
from public.shells
cross join lateral (values
  ('W',2,6),('X',3,10),('Y',5,18),('Z',6,22)
) as g(generation,hull,license_level)
where shells.id=1 and shells.generation=g.generation
on conflict(shell_id) do nothing;

create or replace function public.shell_structure_generation_sync()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  v_hull integer;
  v_license integer;
  v_max integer;
  v_max_spares integer;
  v_structures jsonb;
  v_id text;
  v_hp integer;
begin
  if new.generation is not distinct from old.generation then return new; end if;
  select g.hull,g.license_level into v_hull,v_license from (values
    ('W',2,6),('X',3,10),('Y',5,18),('Z',6,22)
  ) as g(generation,hull,license_level) where g.generation=new.generation;
  v_max := 10+2*v_hull+ceil(v_license::numeric/2)::integer;
  v_max_spares := 5+floor(v_hull::numeric/2)::integer;
  select structures into v_structures from public.shell_structure_state where shell_id=1 for update;
  if v_structures is not null then
    foreach v_id in array array['core','hull','left_arm','right_arm','back','legs','disk'] loop
      v_hp := greatest(0,least(v_max,coalesce((v_structures->v_id->>'ahp')::integer,v_max)));
      v_structures := jsonb_set(v_structures,array[v_id],jsonb_build_object('ahp',v_hp,'maxAHP',v_max),true);
    end loop;
    update public.shell_structure_state set structures=v_structures,spares=least(spares,v_max_spares),max_spares=v_max_spares,updated_at=now() where shell_id=1;
  end if;
  return new;
end $$;
create trigger shell_structure_generation_sync
  after update of generation on public.shells
  for each row execute function public.shell_structure_generation_sync();

create or replace function public.shell_structure_state_configure(p_temporary_hp integer default null,p_conditions jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_state public.shell_structure_state%rowtype;
begin
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  if p_temporary_hp is not null and p_temporary_hp<0 then raise exception 'Temporary HP cannot be negative'; end if;
  if p_conditions is not null then
    if jsonb_typeof(p_conditions)<>'array' then raise exception 'Conditions must be a list'; end if;
    if exists(select 1 from jsonb_array_elements(p_conditions) c where c->>'id' not in ('impaired','shredded','suppressed','slowed','immobilized','stunned','unconscious','prone','grappled','invisible','hidden','ethereal') or coalesce(length(c->>'duration'),0)>200) then
      raise exception 'Invalid Shell condition';
    end if;
  end if;
  update public.shell_structure_state set
    temporary_hp=coalesce(p_temporary_hp,temporary_hp),
    conditions=coalesce(p_conditions,conditions),
    updated_at=now()
  where shell_id=1 returning * into v_state;
  return to_jsonb(v_state);
end $$;

create or replace function public.shell_structure_damage(p_target text,p_incoming integer,p_equipment_instance uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_state public.shell_structure_state%rowtype;
  v_structures jsonb;
  v_target text:=p_target;
  v_core_exposed boolean;
  v_non_hull_faces integer;
  v_divisor integer;
  v_absorbed integer;
  v_after_barrier integer;
  v_modifier integer:=1;
  v_damage integer;
  v_old_hp integer;
  v_new_hp integer;
  v_explosion_events jsonb;
  v_generation text;
  v_grit integer;
  v_dc integer;
  v_result jsonb;
begin
  if p_incoming is null or p_incoming<0 then raise exception 'Damage must be a non-negative whole number'; end if;
  if p_equipment_instance is not null then
    select structure into v_target from public.shell_equipment where id=p_equipment_instance and shell_id=1;
    if v_target is null then raise exception 'Equipment instance not found'; end if;
  end if;
  if v_target not in ('core','hull','left_arm','right_arm','back','legs','disk') then raise exception 'Invalid target structure'; end if;
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  if not found then raise exception 'Shell structure state is missing'; end if;
  v_structures:=v_state.structures;
  with faces(face_id,original_structure) as (values
    ('front','hull'),('left','left_arm'),('right','right_arm'),('back','back'),('bottom','legs'),('top','disk')
  ), occupants as (
    select case
      when coalesce((v_structures->f.original_structure->>'ahp')::integer,0)>0 then f.original_structure
      when coalesce((v_structures->'hull'->>'ahp')::integer,0)>0 then 'hull'
      else 'core'
    end as exposed from faces f
  )
  select count(*) filter(where exposed not in ('hull','core')),bool_or(exposed='core')
    into v_non_hull_faces,v_core_exposed from occupants;
  v_non_hull_faces:=coalesce(v_non_hull_faces,0);
  v_core_exposed:=coalesce(v_core_exposed,false);
  if v_target='core' and not v_core_exposed then raise exception 'The Core is not exposed by any face'; end if;
  v_absorbed:=least(v_state.temporary_hp,p_incoming);
  v_after_barrier:=p_incoming-v_absorbed;
  v_damage:=v_after_barrier;
  if v_target='hull' then
    v_divisor:=1+v_non_hull_faces;
    v_modifier:=v_divisor;
    v_damage:=floor(v_after_barrier::numeric/v_divisor)::integer;
  elsif v_target='core' and v_core_exposed then
    v_modifier:=2;
    v_damage:=v_after_barrier*2;
  end if;
  v_old_hp:=(v_structures->v_target->>'ahp')::integer;
  v_new_hp:=greatest(0,v_old_hp-v_damage);
  v_structures:=jsonb_set(v_structures,array[v_target,'ahp'],to_jsonb(v_new_hp),false);
  v_explosion_events:=v_state.explosion_events;
  if v_target='core' and v_old_hp>0 and v_new_hp=0 then
    select generation into v_generation from public.shells where id=1;
    v_grit:=case v_generation when 'W' then 3 when 'X' then 5 when 'Y' then 9 when 'Z' then 11 end;
    v_dc:=10+v_grit;
    v_explosion_events:=v_explosion_events||jsonb_build_array(jsonb_build_object(
      'eventId',gen_random_uuid()::text,
      'triggeredAt',now(),
      'resolveWhen','end_of_next_turn',
      'status','pending_resolution',
      'sourceProfile',jsonb_build_object('area','Burst 2','damage','4d6 Explosive','save','Agility','success','half damage'),
      'convertedProfile',jsonb_build_object('area','20 ft burst','damage','8d6 Force','save','Agility (Dexterity)','dc',v_dc,'success','half damage, rounded down'),
      'consequences',jsonb_build_array('Original Reactor Meltdown annihilates the mech wreck and kills any pilot inside. Shell Hangar has no pilot entity; the Shell is already shut down by Core destruction.')
    ));
  end if;
  update public.shell_structure_state set structures=v_structures,temporary_hp=v_state.temporary_hp-v_absorbed,explosion_events=v_explosion_events,updated_at=now() where shell_id=1 returning * into v_state;
  v_result:=to_jsonb(v_state)||jsonb_build_object('resolution',jsonb_build_object('target',v_target,'incomingDamage',p_incoming,'temporaryHpAbsorbed',v_absorbed,'damageAfterBarrier',v_after_barrier,'structuralModifier',v_modifier,'structuralDamage',v_damage,'resultingAHP',v_new_hp,'temporaryHpRemaining',v_state.temporary_hp,'coreExposed',v_core_exposed,'hullDamageDivisor',1+v_non_hull_faces));
  return v_result;
end $$;

-- Equipment has no separate integrity pool. A destroyed item destroys its parent structure.
create or replace function public.shell_structure_destroy_equipment(p_instance uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_structure text;
  v_state public.shell_structure_state%rowtype;
  v_old_hp integer;
begin
  select structure into v_structure from public.shell_equipment where id=p_instance and shell_id=1;
  if v_structure is null then raise exception 'Equipment instance not found'; end if;
  select * into v_state from public.shell_structure_state where shell_id=1 for update;
  v_old_hp:=(v_state.structures->v_structure->>'ahp')::integer;
  if v_old_hp>0 then
    update public.shell_structure_state set structures=jsonb_set(structures,array[v_structure,'ahp'],'0'::jsonb,false),updated_at=now()
      where shell_id=1 returning * into v_state;
  end if;
  return to_jsonb(v_state)||jsonb_build_object('destroyedStructure',v_structure,'equipmentRemainsInLoadout',true);
end $$;

create or replace function public.shell_structure_repair(p_target text,p_external_assistance boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_state public.shell_structure_state%rowtype;
  v_generation text;
  v_max_spares integer;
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
  if (v_core_hp<=0 or exists(select 1 from jsonb_array_elements(v_conditions) c where c->>'id'='unconscious')) and not coalesce(p_external_assistance,false) then
    raise exception 'A destroyed or unconscious Shell cannot perform its own Repair; mark external assistance';
  end if;
  v_cost:=case when (v_state.structures->p_target->>'ahp')::integer<=0 and p_target='core' then 4 when (v_state.structures->p_target->>'ahp')::integer<=0 then 2 else 1 end;
  if v_state.spares<v_cost then raise exception 'Not enough Spares'; end if;
  v_max_hp:=(v_state.structures->p_target->>'maxAHP')::integer;
  v_structures:=jsonb_set(v_state.structures,array[p_target,'ahp'],to_jsonb(v_max_hp),false);
  update public.shell_structure_state set structures=v_structures,spares=v_state.spares-v_cost,updated_at=now() where shell_id=1 returning * into v_state;
  return to_jsonb(v_state)||jsonb_build_object('repair',jsonb_build_object('target',p_target,'spareCost',v_cost,'actionPointCost',2,'restoredAHP',v_max_hp,'pendingExplosionEventsRemainScheduled',jsonb_array_length(v_state.explosion_events)>0));
end $$;

create or replace function public.shell_equipment_change(p_action text,p_instance uuid default null,p_weapon_id text default null,p_structure text default null)
returns setof public.shell_equipment language plpgsql security definer set search_path=public as $$
declare
  current_generation text;
  total_sp integer;
  used_sp integer;
  item_cost integer;
  structure_hp integer;
begin
  if p_action not in ('equip','move','unequip') then raise exception 'Invalid equipment action'; end if;
  if p_action in ('equip','move') and p_structure not in ('left_arm','right_arm','back','legs','disk') then raise exception 'This structure cannot mount equipment'; end if;
  select generation into current_generation from public.shells where id=1 for update;
  if current_generation is null then raise exception 'Shared Shell not found'; end if;
  if p_action in ('equip','move') then
    select (structures->p_structure->>'ahp')::integer into structure_hp from public.shell_structure_state where shell_id=1 for update;
    if structure_hp is null or structure_hp<=0 then raise exception 'Cannot mount equipment on a destroyed structure'; end if;
  end if;
  total_sp:=case current_generation when 'W' then 17 when 'X' then 19 when 'Y' then 24 when 'Z' then 27 end;
  if p_action='equip' then
    select sp_cost into item_cost from public.shell_weapon_catalog where weapon_id=p_weapon_id;
    if item_cost is null then raise exception 'Weapon not found'; end if;
    select coalesce(sum(c.sp_cost),0) into used_sp from public.shell_equipment e join public.shell_weapon_catalog c using(weapon_id) where e.shell_id=1;
    if used_sp+item_cost>total_sp then raise exception 'Not enough System Points'; end if;
    return query insert into public.shell_equipment(shell_id,structure,weapon_id) values(1,p_structure,p_weapon_id) returning *;
  elsif p_action='move' then
    return query update public.shell_equipment set structure=p_structure where id=p_instance and shell_id=1 returning *;
    if not found then raise exception 'Equipment instance not found'; end if;
  else
    return query delete from public.shell_equipment where id=p_instance and shell_id=1 returning *;
    if not found then raise exception 'Equipment instance not found'; end if;
  end if;
end $$;

revoke all on function public.shell_structure_state_configure(integer,jsonb) from public;
revoke all on function public.shell_structure_damage(text,integer,uuid) from public;
revoke all on function public.shell_structure_destroy_equipment(uuid) from public;
revoke all on function public.shell_structure_repair(text,boolean) from public;
grant execute on function public.shell_structure_state_configure(integer,jsonb) to anon,authenticated;
grant execute on function public.shell_structure_damage(text,integer,uuid) to anon,authenticated;
grant execute on function public.shell_structure_destroy_equipment(uuid) to anon,authenticated;
grant execute on function public.shell_structure_repair(text,boolean) to anon,authenticated;
revoke all on function public.shell_equipment_change(text,uuid,text,text) from public;
grant execute on function public.shell_equipment_change(text,uuid,text,text) to anon,authenticated;
