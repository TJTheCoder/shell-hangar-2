/* eslint-disable @typescript-eslint/no-require-imports -- deterministic CommonJS converter */
const fs=require('node:fs'); const path=require('node:path');
const root=path.join(__dirname,'..');
const frames=JSON.parse(fs.readFileSync(path.join(root,'data/original-frames.json'),'utf8'));
const systems=JSON.parse(fs.readFileSync(path.join(root,'data/original-systems.json'),'utf8'));
const names=fs.existsSync(path.join(root,'data/catalog-name-overrides.json'))?JSON.parse(fs.readFileSync(path.join(root,'data/catalog-name-overrides.json'),'utf8')):{};
const wheels={Kinetic:['Slashing','Bludgeoning','Piercing','Poison'],Explosive:['Fire','Cold','Lightning','Thunder','Acid'],Energy:['Psychic','Necrotic','Radiant'],Heat:['Force']};
const statePath=path.join(root,'data/damage-wheel-state.json'); const wheelState=JSON.parse(fs.readFileSync(statePath,'utf8'));
const counters={...(wheelState.equipmentCounters??wheelState.counters)};
const previous={};
for(const file of ['converted-frame-specs.json','converted-standard-systems.json','converted-core-systems.json']) if(fs.existsSync(path.join(root,'data',file))) for(const item of JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8'))) previous[item.id]=item;
function expression(value){if(typeof value==='number')return `${value}d4`;const s=String(value??'0').trim();if(/^\d+$/.test(s))return `${s}d4`;return s.replace(/(\d+)d(\d+)\b/gi,(_,n,sides)=>`${Number(n)*(Number(sides)===3?1:2)}d${Number(sides)===3?6:sides}`).replace(/\+(\d+)(?!d)/gi,(_,n)=>` + ${n}d4`)}
function convertRecord(record,id,kind,meta={}){
 const prior=previous[id]; const assignments={...(prior?.damageTypeWheelAssignments??{})}; const sourceDeep=JSON.parse(JSON.stringify(record));
 const damage=[]; const ranges=[]; const unresolved=new Set();
 function visit(value,key=''){
  if(Array.isArray(value))return value.map((entry)=>visit(entry,key));
  if(!value||typeof value!=='object')return value;
  const out={};
  for(const [k,v] of Object.entries(value)){
   if(k==='damage'&&Array.isArray(v)){out[k]=v.map((part)=>{
    const sourceType=part.type; const sourceValue=part.val; let damageType=sourceType; let unresolvedReason=null;
    let directDamage=null;
    if(sourceType==='Burn'){damageType='Force';const n=Number(sourceValue);if(Number.isInteger(n)&&n>=0)directDamage=`${n}d6`;else unresolvedReason='burn_value_not_numeric'}
    else if(sourceType==='Heat'){damageType=null;unresolvedReason='heat_resource_damage_not_hp_damage';unresolved.add(unresolvedReason)}
    else if(sourceType==='Variable')damageType='Omni';
    else if(wheels[sourceType]){
      if(sourceType==='Heat')damageType='Force';
      else if(assignments[sourceType])damageType=assignments[sourceType];
      else {const wheel=wheels[sourceType];damageType=wheel[(counters[sourceType]??0)%wheel.length];counters[sourceType]=(counters[sourceType]??0)+1;assignments[sourceType]=damageType;}
    }
    const result={...part,sourceType,sourceValue,damage:directDamage??expression(part.val),damageType,unresolved:unresolvedReason,advancesWheel:Boolean(wheels[sourceType]&&sourceType!=='Heat')};damage.push(result);return result;
   }); continue;}
   if(k==='range'&&Array.isArray(v)){out.ranges=v.map((r)=>{const feet=Number(r.val)*10;const result={...r,sourceValue:r.val,feet:r.type==='Threat'?null:Number.isFinite(feet)?feet:null,reachFeet:r.type==='Threat'&&Number.isFinite(feet)?feet:null,shape:['Blast','Burst','Cone','Line'].includes(r.type)?r.type:null};ranges.push(result);return result});continue;}
   if(k==='activation'){const costs={Quick:{type:'ap',ap:1},'Quick Tech':{type:'ap',ap:1},Full:{type:'ap',ap:2},'Full Tech':{type:'ap',ap:2},Invade:{type:'ap',ap:1},Protocol:{type:'first_action',ap:0},Free:{type:'free'},Reaction:{type:'reaction'},None:{type:'passive'}};const converted=costs[v];if(!converted)unresolved.add(`unknown_activation_${String(v).toLowerCase().replaceAll(' ','_')}`);Object.assign(out,{sourceActivation:v,actionCost:converted??null});out[k]=v;continue;}
   if(k==='tags'&&Array.isArray(v)){out[k]=v.map((tag)=>{if(tag.id==='tg_loading')return {...tag,converted:'Complexity 4'};if(tag.id==='tg_limited'){const n=Number(tag.val??1);if(Number.isFinite(n))return {...tag,converted:`Complexity ${11-n}`};unresolved.add('randomized_limited_requires_expected_value');}if(tag.id==='tg_danger_zone')return {...tag,converted:'Failing'};if(tag.id==='tg_heat_self')return {...tag,converted:'Instability'};if(tag.id==='tg_seeking')return {...tag,converted:'Homing'};if(tag.id==='tg_ordnance')return {...tag,converted:'Siege'};if(tag.id==='tg_exotic')return {...tag,playerFacing:false};return tag});continue;}
   if(typeof v==='string'){
    if(/\b(?:heat|core point|core power|license level|core bonus|loading|limited charges?|quick action|full action|quick tech|full tech|invade|jammed|silenced|overcharge|danger zone|overwatch|brace|skirmish|barrage|boost|bolster|fragment signal|lock on)\b/i.test(v))unresolved.add('source_terminology_or_resource_needs_contextual_conversion');
    out[k]=v;
   } else out[k]=visit(v,k);
  }
  return out;
 }
 const mechanics=visit(record);
 const fantasyName=names[id]??null;
 const item={id,kind,name:fantasyName,originalName:record.name??meta.originalName??record.active_name??record.passive_name??id,source:record._source??meta.source??null,sourceFrameId:meta.sourceFrameId??null,original:sourceDeep,converted:mechanics,damage,ranges,damageTypeWheelAssignments:assignments,spCost:kind==='standard-system'?Number(record.sp??0):0,conversionStatus:fantasyName?'needs_effect_review':'needs_name_and_effect_review',reviewFlags:[...unresolved]};
 if(!fantasyName)unresolved.add('fantasy_name_not_written');
 item.reviewFlags=[...unresolved];
 return item;
}
const frameSpecs=[]; const coreSystems=[]; const deployables=[];
for(const frame of frames){
 (frame.traits??[]).forEach((trait,index)=>{const id=`${frame.id}::trait:${index+1}`;frameSpecs.push(convertRecord(trait,id,'frame-spec',{sourceFrameId:frame.id,originalName:trait.name,source:frame._source}));for(const d of trait.deployables??[])deployables.push({id:`${id}::${d.id??d.name}`,sourceOwnerId:id,original:d,converted:visitDeployable(d)})});
 if(frame.core_system){const id=`${frame.id}::core`;coreSystems.push(convertRecord(frame.core_system,id,'core-system',{sourceFrameId:frame.id,originalName:frame.core_system.name??frame.core_system.active_name,source:frame._source}));for(const d of frame.core_system.deployables??[])deployables.push({id:`${id}::${d.id??d.name}`,sourceOwnerId:id,original:d,converted:visitDeployable(d)})}
}
function visitDeployable(d){return JSON.parse(JSON.stringify(d))}
const standard=systems.map((item)=>{const result=convertRecord(item,item.id,'standard-system');for(const d of item.deployables??[])deployables.push({id:`${item.id}::${d.id??d.name}`,sourceOwnerId:item.id,original:d,converted:visitDeployable(d)});return result});
for(const [file,rows] of [['converted-frame-specs.json',frameSpecs],['converted-standard-systems.json',standard],['converted-core-systems.json',coreSystems],['converted-deployables.json',deployables]])fs.writeFileSync(path.join(root,'data',file),JSON.stringify(rows,null,2)+'\n');
wheelState.equipmentCounters=counters;fs.writeFileSync(statePath,JSON.stringify(wheelState,null,2)+'\n');
console.log(JSON.stringify({frameSpecs:frameSpecs.length,standardSystems:standard.length,coreSystems:coreSystems.length,deployables:deployables.length,completedNames:[...frameSpecs,...standard,...coreSystems].filter(x=>x.name).length,recordsNeedingReview:[...frameSpecs,...standard,...coreSystems].filter(x=>x.reviewFlags.length).length,wheelCounters:counters},null,2));
