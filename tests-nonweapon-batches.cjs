const fs=require('node:fs');const assert=require('node:assert/strict');
const curated=JSON.parse(fs.readFileSync('data/nonweapon-manual-conversions.json','utf8'));
const batches=JSON.parse(fs.readFileSync('data/nonweapon-conversion-batches.json','utf8'));
const categories=[
 ['data/converted-standard-systems.json','standard-system'],
 ['data/converted-frame-specs.json','frame-spec'],
 ['data/converted-core-systems.json','core-system'],
 ['data/converted-deployables.json','deployable'],
];
const categoryById=new Map();const records=new Map(categories.flatMap(([file,kind])=>JSON.parse(fs.readFileSync(file,'utf8')).map((item)=>{categoryById.set(item.id,kind);return [item.id,item]})));
assert.ok(Object.keys(curated).length>=15,'The first substantive conversion batch must remain recorded');
assert.deepEqual(new Set(Object.keys(curated)),new Set(Object.values(batches).flatMap((batch)=>batch.sourceIds)),'Curated conversions and persistent batch registry agree');
for(const [batchId,batch] of Object.entries(batches))assert.ok(batch.sourceIds.length>=15&&batch.sourceIds.length<=25,`${batchId} contains a reviewable batch of 15–25 entries`);
for(const [id,conversion] of Object.entries(curated)){
 const item=records.get(id);assert.ok(item,`${id} retains a stable catalog record`);
 assert.ok(item.original&&item.originalName,`${id} retains its complete source record and original name`);
 assert.ok(item.name&&item.playerDescription&&item.mechanics,`${id} has name, player rules text, and structured mechanics`);
 assert.equal(item.conversionStatus,'complete',`${id} is marked complete`);
 assert.deepEqual(item.reviewFlags,[],`${id} has no unresolved review flags`);
 assert.equal(item.kind,categoryById.get(id),`${id} remains in its original catalog category`);
 if(item.kind==='frame-spec'||item.kind==='core-system')assert.equal(item.spCost,0,`${id} has no SP cost`);
 if(item.kind==='standard-system')assert.equal(item.spCost,item.original.sp,`${id} preserves its original SP cost`);
 assert.equal(item.original.name,item.originalName,`${id} preserves source name internally`);
 assert.equal(item.name,conversion.name,`${id} uses its curated name`);
}
const completed=[...records.values()].filter((item)=>item.conversionStatus==='complete');
assert.equal(completed.length,Object.keys(curated).length,'Exactly the individually curated entries are marked complete');
assert.ok(completed.every((item)=>item.playerDescription.length>15),'Completed rules text is substantive');
const names=new Map();for(const item of completed){const prior=names.get(item.name);if(prior)assert.deepEqual(item.mechanics,prior.mechanics,`Repeated name ${item.name} is reserved for mechanically identical traits`);else names.set(item.name,item)}
console.log(`Individually converted nonweapon records validated: ${completed.length}; 0 source IDs changed.`);
