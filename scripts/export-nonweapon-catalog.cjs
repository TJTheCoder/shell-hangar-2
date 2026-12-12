/* eslint-disable @typescript-eslint/no-require-imports -- deterministic CommonJS SQL exporter */
const fs=require('node:fs');const path=require('node:path');const root=path.join(__dirname,'..');
const files=['converted-standard-systems.json','converted-frame-specs.json','converted-core-systems.json','converted-deployables.json'];
const allRows=files.flatMap((file)=>JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8')));
const rows=process.argv.includes('--complete-only')?allRows.filter((item)=>item.conversionStatus==='complete'):allRows;
function q(value){return value==null?'null':`'${String(value).replaceAll("'","''")}'`}
const values=rows.map((item)=>`(${q(item.id)},${q(item.kind)},${q(item.name)},${q(item.originalName??item.original?.name??item.id)},${q(item.sourceFrameId??item.sourceOwnerId??null)},${Number(item.spCost??0)},${q(item.conversionStatus==='complete'?'complete':'pending')},${q(JSON.stringify(item))}::jsonb)`).join(',\n');
const sql=`-- Generated from pinned source records and converted nonweapon catalogs. Stable IDs and source records are retained.\ninsert into public.shell_nonweapon_catalog (id,kind,name,original_name,source_owner_id,sp_cost,conversion_status,details) values\n${values}\non conflict (id) do update set kind=excluded.kind,name=excluded.name,original_name=excluded.original_name,source_owner_id=excluded.source_owner_id,sp_cost=excluded.sp_cost,conversion_status=excluded.conversion_status,details=excluded.details;\n`;
const output=path.resolve(process.argv[2]??'data/nonweapon-catalog-refresh.sql');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,sql);console.log(`Wrote ${rows.length} nonweapon catalog records to ${output}`);
