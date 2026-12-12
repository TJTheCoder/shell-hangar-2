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
for(const [batchId,batch] of Object.entries(batches))assert.ok(batch.sourceIds.length>=10&&batch.sourceIds.length<=25,`${batchId} contains a reviewable batch of 10–25 entries`);
assert.ok(batches.batch_003.blockedIds.includes('ms___scorpion_v70.1'),'The reviewed Scorpion system remains explicitly blocked');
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
const frameSpecs=JSON.parse(fs.readFileSync('data/converted-frame-specs.json','utf8'));
const identities=JSON.parse(fs.readFileSync('data/frame-spec-logical-identities.json','utf8')).groups;
const seen=new Set();for(const [logicalId,ids] of Object.entries(identities))for(const id of ids){assert.ok(frameSpecs.some((item)=>item.id===id),`${logicalId} preserves source id ${id}`);assert.ok(!seen.has(id),`${id} belongs to one logical group`);seen.add(id)}
const logicalCount=frameSpecs.length-Object.values(identities).reduce((n,ids)=>n+ids.length-1,0);
assert.equal(frameSpecs.length,139,'The full source Frame Spec record count remains 139');
assert.equal(logicalCount,119,'Identified duplicate and equivalent Frame Specs consolidate to 119 logical selections');
const availableLogical=new Set(completed.filter((item)=>item.kind==='frame-spec').map((item)=>item.logicalId??item.id));
assert.equal(availableLogical.size,31,'Available Frame Specs are deduplicated by logical identity');
const review=JSON.parse(fs.readFileSync('data/nonweapon-review-status.json','utf8'));
assert.equal(review.sourceRecordCount,425,'Every source record has an independent review status');
assert.equal(review.statuses.blocked,10,'Only the ten individually reviewed enemy-Heat effects are currently blocked');
assert.equal(review.statuses.unreviewed,370,'Unreviewed entries remain distinct from genuine blockers');
assert.equal(review.statuses.available,31,'Previously deployed source records remain available');
assert.equal(review.statuses.mechanically_validated,14,'Batch 003 is validated but not yet integrated');
console.log(`Individually converted nonweapon records validated: ${completed.length}; ${availableLogical.size} distinct Frame Specs available; 0 source IDs changed.`);
