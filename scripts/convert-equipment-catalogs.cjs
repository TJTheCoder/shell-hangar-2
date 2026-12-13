/* eslint-disable @typescript-eslint/no-require-imports -- deterministic CommonJS converter */
const fs=require('node:fs'); const path=require('node:path');
const root=path.join(__dirname,'..');
const frames=JSON.parse(fs.readFileSync(path.join(root,'data/original-frames.json'),'utf8'));
const systems=JSON.parse(fs.readFileSync(path.join(root,'data/original-systems.json'),'utf8'));
const names=fs.existsSync(path.join(root,'data/catalog-name-overrides.json'))?JSON.parse(fs.readFileSync(path.join(root,'data/catalog-name-overrides.json'),'utf8')):{};
const manual=JSON.parse(fs.readFileSync(path.join(root,'data/nonweapon-manual-conversions.json'),'utf8'));
const manualDeployablesPath=path.join(root,'data/nonweapon-deployable-manual-conversions.json');
const manualDeployables=fs.existsSync(manualDeployablesPath)?JSON.parse(fs.readFileSync(manualDeployablesPath,'utf8')):{};
const wheels={Kinetic:['Slashing','Bludgeoning','Piercing','Poison'],Explosive:['Fire','Cold','Lightning','Thunder','Acid'],Energy:['Psychic','Necrotic','Radiant'],Heat:['Force']};
const statePath=path.join(root,'data/damage-wheel-state.json'); const wheelState=JSON.parse(fs.readFileSync(statePath,'utf8'));
const counters={...(wheelState.equipmentCounters??wheelState.counters)};
const previous={};
for(const file of ['converted-frame-specs.json','converted-standard-systems.json','converted-core-systems.json','converted-deployables.json']) if(fs.existsSync(path.join(root,'data',file))) for(const item of JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8'))) previous[item.id]=item;
function expression(value){if(typeof value==='number')return `${value}d4`;const s=String(value??'0').trim();if(/^\d+$/.test(s))return `${s}d4`;return s.replace(/(\d+)d(\d+)\b/gi,(_,n,sides)=>`${Number(n)*(Number(sides)===3?1:2)}d${Number(sides)===3?6:sides}`).replace(/\+(\d+)(?!d)/gi,(_,n)=>` + ${n}d4`)}
const approvedText=[
 [/\bJAMMED\b|\bJammed\b/g,'Suppressed'],[/\bSILENCED\b|\bSilenced\b/g,'Suppressed'],
 [/\bLOCK ON\b|\bLock On\b/g,'advantage on its next applicable attack'],
 [/\bOVERSHIELD\b|\bOvershield\b/g,'temporary HP'],
 [/\bDANGER ZONE\b|\bDanger Zone\b/g,'Failing (mounted structure at or below half AHP)'],
 [/\bHEAT \(SELF\)\b/g,'Instability (Force self-damage to the mounted structure)'],
 [/\bOVERKILL\b|\bOverkill\b/g,'Savage'],[/\bRELIABLE\b|\bReliable\b/g,'Graze'],
 [/\bIMPAIRED\b|\bImpaired\b/g,'disadvantage on attack rolls, ability checks, and saving throws'],
 [/\bSHREDDED\b|\bShredded\b/g,'AC reduced by 2 and no damage resistances'],
 [/\bSLOWED\b|\bSlowed\b/g,'half movement speed'],[/\bIMMOBILIZED\b|\bImmobilized\b/g,'movement speed 0'],
 [/\bOVERTURNED\b/g,'Prone'],[/\bINTANGIBLE\b|\bIntangible\b/g,'Ethereal'],
];
function convertText(value){if(typeof value!=='string')return value;return approvedText.reduce((text,[pattern,replacement])=>text.replace(new RegExp(pattern.source,pattern.flags.includes('i')?pattern.flags:`${pattern.flags}i`),replacement),value)}
function resolveManualDamage(mechanics,assignments,damage,id){
 if(!mechanics||typeof mechanics!=='object')return mechanics;
 const output=JSON.parse(JSON.stringify(mechanics));
 for(const component of output.damageComponents??[]){
  const sourceType=component.sourceType;
  if(!wheels[sourceType]||sourceType==='Heat')throw new Error(`${id} has invalid wheel-based manual damage type ${sourceType}`);
  if(component.assignFromDamageWheel&&!assignments[sourceType]){const wheel=wheels[sourceType];assignments[sourceType]=wheel[(counters[sourceType]??0)%wheel.length];counters[sourceType]=(counters[sourceType]??0)+1;}
  const requestedType=component.damageType??assignments[sourceType];
  if(!requestedType)continue;
  if(component.sourceCounter!==undefined&&wheels[sourceType][component.sourceCounter%wheels[sourceType].length]!==requestedType)throw new Error(`${id} ${sourceType} assignment ${requestedType} conflicts with recorded wheel counter ${component.sourceCounter}`);
  if(assignments[sourceType]&&assignments[sourceType]!==requestedType)throw new Error(`${id} manual ${sourceType} assignment conflicts with its preserved ${assignments[sourceType]} wheel result`);
  assignments[sourceType]=requestedType;
  component.damageType=requestedType;component.damage=component.damage??expression(component.sourceValue);component.advancesWheel=component.advancesWheel??Boolean(component.assignFromDamageWheel||component.sourceCounter!==undefined);
  const existing=damage.find((entry)=>entry.sourceType===sourceType&&String(entry.sourceValue)===String(component.sourceValue));
  if(existing){if(existing.damageType!==requestedType)throw new Error(`${id} manual ${sourceType} assignment conflicts with converted damage ${existing.damageType}`);component.damage=existing.damage;continue;}
  damage.push({sourceType,sourceValue:component.sourceValue,damage:component.damage,damageType:component.damageType,unresolved:null,advancesWheel:component.advancesWheel,sourceId:id,manualComponent:true});
 }
 return output;
}
function resolveDamageText(value,mechanics,assignments){
 if(typeof value!=='string')return value;
 return value.replace(/\{\{damage:([A-Za-z]+)\}\}/g,(_,sourceType)=>mechanics?.damageComponents?.find((component)=>component.sourceType===sourceType)?.damageType??assignments[sourceType]??sourceType)
  .replace(/\{\{dice:([A-Za-z]+):([^}]+)\}\}/g,(_,sourceType,sourceValue)=>mechanics?.damageComponents?.find((component)=>component.sourceType===sourceType&&String(component.sourceValue)===sourceValue)?.damage??expression(sourceValue));
}
function resolveManualTemplates(value,mechanics,assignments){
 if(typeof value==='string')return resolveDamageText(value,mechanics,assignments);
 if(Array.isArray(value))return value.map((item)=>resolveManualTemplates(item,mechanics,assignments));
 if(!value||typeof value!=='object')return value;
 return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,resolveManualTemplates(item,mechanics,assignments)]));
}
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
   if(k==='tags'&&Array.isArray(v)){out[k]=v.map((tag)=>{if(tag.id==='tg_loading')return {...tag,converted:'Complexity 4',playerFacing:true};if(tag.id==='tg_limited'){const n=Number(tag.val??1);if(Number.isFinite(n))return {...tag,converted:`Complexity ${11-n}`,playerFacing:true};unresolved.add('randomized_limited_requires_expected_value');}if(tag.id==='tg_danger_zone')return {...tag,converted:'Failing',playerFacing:true};if(tag.id==='tg_heat_self')return {...tag,converted:'Instability',selfDamage:'1d4 Force per source point to the mounted structure',playerFacing:true};if(tag.id==='tg_reliable')return {...tag,converted:`Graze ${Number(tag.val??1)}`,damageFloor:2*Number(tag.val??1),playerFacing:true};if(tag.id==='tg_overkill')return {...tag,converted:'Savage',rerollDamageOnOne:true,rerollSelfDamage:'1d4 Force to mounted structure',playerFacing:true};if(tag.id==='tg_variable')return {...tag,converted:'Omni',damageTypeChoices:['Acid','Bludgeoning','Cold','Fire','Lightning','Necrotic','Piercing','Poison','Psychic','Radiant','Slashing','Thunder'],advancesWheel:false,playerFacing:true};if(tag.id==='tg_seeking')return {...tag,converted:'Homing'};if(tag.id==='tg_ordnance')return {...tag,converted:'Siege'};if(tag.id==='tg_exotic')return {...tag,playerFacing:false};if(tag.id==='tg_ap')return {...tag,converted:`+${Math.max(1,Number(tag.val??1))} attack roll modifier`,playerFacing:false};return tag});continue;}
   if(typeof v==='string'){
    if(/\b(?:heat|core point|core power|license level|core bonus|loading|limited charges?|quick action|full action|quick tech|full tech|invade|jammed|silenced|overcharge|danger zone|overwatch|brace|skirmish|barrage|boost|bolster|fragment signal|lock on|burn|exposed)\b/i.test(v))unresolved.add('source_terminology_or_resource_needs_contextual_conversion');
    out[k]=convertText(v);
   } else out[k]=visit(v,k);
  }
  return out;
 }
 const mechanics=visit(record);
 const curated=manual[id]??null;
 const curatedMechanics=resolveManualDamage(curated?.mechanics,assignments,damage,id);
 const resolvedMechanics=resolveManualTemplates(curatedMechanics,curatedMechanics,assignments);
 const playerDescription=resolveDamageText(curated?.playerDescription,resolvedMechanics,assignments);
 const fantasyName=curated?.name??names[id]??null;
 const item={id,kind,name:fantasyName,logicalId:curated?.logicalId??id,originalName:record.name??meta.originalName??record.active_name??record.passive_name??id,source:record._source??meta.source??null,sourceFrameId:meta.sourceFrameId??null,original:sourceDeep,converted:mechanics,damage,ranges,damageTypeWheelAssignments:assignments,spCost:kind==='standard-system'?Number(record.sp??0):0,conversionStatus:fantasyName?'needs_effect_review':'needs_name_and_effect_review',reviewFlags:[...unresolved]};
 if(!fantasyName)unresolved.add('fantasy_name_not_written');
 item.reviewFlags=[...unresolved];
 if(curated){
  item.name=curated.name;
  item.playerDescription=playerDescription;
  item.mechanics=resolvedMechanics;
  item.converted={...item.converted,description:playerDescription,effect:playerDescription};
  item.conversionStatus='complete';
  item.reviewFlags=[];
  item.manualConversion=true;
 }
 return item;
}
const frameSpecs=[]; const coreSystems=[]; const deployables=[];
for(const frame of frames){
 (frame.traits??[]).forEach((trait,index)=>{const id=`${frame.id}::trait:${index+1}`;frameSpecs.push(convertRecord(trait,id,'frame-spec',{sourceFrameId:frame.id,originalName:trait.name,source:frame._source}));for(const d of trait.deployables??[]){const deployableId=`${id}::${d.id??d.name}`;deployables.push(makeDeployable(d,deployableId,id))}});
 if(frame.core_system){const id=`${frame.id}::core`;coreSystems.push(convertRecord(frame.core_system,id,'core-system',{sourceFrameId:frame.id,originalName:frame.core_system.name??frame.core_system.active_name,source:frame._source}));for(const d of frame.core_system.deployables??[]){const deployableId=`${id}::${d.id??d.name}`;deployables.push(makeDeployable(d,deployableId,id))}}
}
function makeDeployable(d,id,sourceOwnerId){
 const converted=visitDeployable(d,id);
 return {id,kind:'deployable',name:converted.name??null,originalName:d.name??d.id??id,sourceOwnerId,original:d,converted,playerDescription:converted.playerDescription??null,mechanics:converted.mechanics??null,damage:converted.damage??[],damageTypeWheelAssignments:converted.damageTypeWheelAssignments??{},conversionStatus:converted.conversionStatus??'needs_review',reviewFlags:converted.reviewFlags??[]};
}
function visitDeployable(d,id){
 const converted=JSON.parse(JSON.stringify(d)); const reviewFlags=[];
 for(const key of ['detail','description','name']) if(typeof converted[key]==='string') converted[key]=convertText(converted[key]);
 for(const key of ['range','recall','redeploy','activation']) if(typeof converted[key]==='string'){
   if(/^Quick Tech$|^Quick$/i.test(converted[key])) converted[`${key}ActionCost`]={type:'ap',ap:1};
   else if(/^Full Tech$|^Full$/i.test(converted[key])) converted[`${key}ActionCost`]={type:'ap',ap:2};
   else if(/^Protocol$/i.test(converted[key])) converted[`${key}ActionCost`]={type:'first_action',ap:0};
   else if(/^Free$/i.test(converted[key])) converted[`${key}ActionCost`]={type:'free'};
   else if(/^Reaction$/i.test(converted[key])) converted[`${key}ActionCost`]={type:'reaction'};
   else if(/^\d+$/.test(converted[key])&&key==='range') converted[`${key}Feet`]=Number(converted[key])*10;
   else if(key==='activation'&&!/^None$/i.test(converted[key])) reviewFlags.push('deployable_activation_semantics_need_review');
 }
 if(converted.hp!=null) reviewFlags.push('deployable_hp_formula_has_no_approved_conversion');
 if(converted.evasion!=null||converted.edef!=null) reviewFlags.push('deployable_defense_statistics_have_no_approved_conversion');
 if(converted.speed!=null) reviewFlags.push('deployable_movement_stat_has_no_approved_conversion');
 if(converted.size!=null) reviewFlags.push('deployable_size_to_huge_grid_conversion_needs_review');
 const manual=manualDeployables[id];
 if(/\b(?:Heat|Burn|Core Point|Jammed|Silenced|Limited|Quick Action|Full Action|Lock On|Exposed)\b/i.test(JSON.stringify(converted))&&!manual) reviewFlags.push('deployable_source_mechanic_needs_contextual_conversion');
 if(!manual)return {...converted,reviewFlags:[...new Set(reviewFlags)]};
 const assignments={...(previous[id]?.damageTypeWheelAssignments??{}),...(manual.wheelAssignments??{})}; const damage=[];
 const mechanics=resolveManualDamage(manual.mechanics,assignments,damage,id);
 const resolvedMechanics=resolveManualTemplates(mechanics,mechanics,assignments);
 const playerDescription=resolveDamageText(manual.playerDescription,resolvedMechanics,assignments);
 const flags=[...new Set([...reviewFlags,...(manual.reviewStatus==='blocked'?[`decision:${manual.decision}`]:[])])];
 return {...converted,name:manual.name??converted.name,detail:playerDescription,description:playerDescription,playerDescription,mechanics:resolvedMechanics,damage,damageTypeWheelAssignments:assignments,conversionStatus:manual.reviewStatus==='mechanically_validated'?'complete':'blocked',reviewFlags:flags,...(manual.decision?{decision:manual.decision,reviewReason:manual.reason}: {})};
}
const standard=systems.map((item)=>{const result=convertRecord(item,item.id,'standard-system');for(const d of item.deployables??[]){const id=`${item.id}::${d.id??d.name}`;deployables.push(makeDeployable(d,id,item.id))}return result});
for(const [file,rows] of [['converted-frame-specs.json',frameSpecs],['converted-standard-systems.json',standard],['converted-core-systems.json',coreSystems],['converted-deployables.json',deployables]])fs.writeFileSync(path.join(root,'data',file),JSON.stringify(rows,null,2)+'\n');
wheelState.equipmentCounters=counters;fs.writeFileSync(statePath,JSON.stringify(wheelState,null,2)+'\n');
console.log(JSON.stringify({frameSpecs:frameSpecs.length,standardSystems:standard.length,coreSystems:coreSystems.length,deployables:deployables.length,completedNames:[...frameSpecs,...standard,...coreSystems].filter(x=>x.name).length,recordsNeedingReview:[...frameSpecs,...standard,...coreSystems].filter(x=>x.reviewFlags.length).length,wheelCounters:counters},null,2));
