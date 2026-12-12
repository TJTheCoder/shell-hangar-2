create or replace view public.shell_nonweapon_catalog_public as
select
  id,
  kind,
  name,
  sp_cost,
  conversion_status,
  jsonb_build_object(
    'playerDescription', details->'playerDescription',
    'mechanics', details->'mechanics'
  ) as details
from public.shell_nonweapon_catalog
where conversion_status='complete' and name is not null;

revoke all on public.shell_nonweapon_catalog from anon,authenticated;
grant select on public.shell_nonweapon_catalog_public to anon,authenticated;
