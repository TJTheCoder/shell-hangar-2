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
assert.deepEqual(new Set(Object.keys(curated)),new Set(Object.entries(batches).filter(([id])=>!['batch_010','batch_014','batch_018','batch_023'].includes(id)).flatMap(([,batch])=>batch.sourceIds)),'Curated conversions and persistent batch registry agree');
for(const [batchId,batch] of Object.entries(batches)){const reviewed=batch.reviewedIds??batch.sourceIds;const minimum=batch.finalRemainder?1:10;assert.ok(reviewed.length>=minimum&&reviewed.length<=25,`${batchId} contains a reviewable batch of 10–25 entries or a final remainder`);}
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
assert.equal(completed.length,Object.keys(curated).length+4,'Manual equipment plus the four validated deployables are marked complete');
assert.ok(completed.every((item)=>item.playerDescription.length>15),'Completed rules text is substantive');
const names=new Map();for(const item of completed){const prior=names.get(item.name);if(prior){const linkedDeployable=item.kind==='deployable'&&item.sourceOwnerId===prior.id||prior.kind==='deployable'&&prior.sourceOwnerId===item.id;assert.ok(linkedDeployable||JSON.stringify(item.mechanics)===JSON.stringify(prior.mechanics),`Repeated name ${item.name} is reserved for identical effects or the same granting system`);}else names.set(item.name,item)}
const frameSpecs=JSON.parse(fs.readFileSync('data/converted-frame-specs.json','utf8'));
const identities=JSON.parse(fs.readFileSync('data/frame-spec-logical-identities.json','utf8')).groups;
const seen=new Set();for(const [logicalId,ids] of Object.entries(identities))for(const id of ids){assert.ok(frameSpecs.some((item)=>item.id===id),`${logicalId} preserves source id ${id}`);assert.ok(!seen.has(id),`${id} belongs to one logical group`);seen.add(id)}
const logicalCount=frameSpecs.length-Object.values(identities).reduce((n,ids)=>n+ids.length-1,0);
assert.equal(frameSpecs.length,139,'The full source Frame Spec record count remains 139');
assert.equal(logicalCount,119,'Identified duplicate and equivalent Frame Specs consolidate to 119 logical selections');
const availableLogical=new Set(completed.filter((item)=>item.kind==='frame-spec').map((item)=>item.logicalId??item.id));
assert.equal(availableLogical.size,73,'Available and mechanically validated Frame Specs are deduplicated by logical identity');
const review=JSON.parse(fs.readFileSync('data/nonweapon-review-status.json','utf8'));
assert.equal(review.sourceRecordCount,425,'Every source record has an independent review status');
assert.equal(review.statuses.blocked,274,'Only individually reviewed source records with concrete unresolved decisions are blocked');
assert.equal(review.statuses.unreviewed ?? 0,0,'Every nonweapon source record has been reviewed');
assert.equal(review.statuses.available,31,'Previously deployed source records remain available');
assert.equal(review.statuses.mechanically_validated,120,'Curated records await production integration');
const deployableManual=JSON.parse(fs.readFileSync('data/nonweapon-deployable-manual-conversions.json','utf8'));
const deployables=JSON.parse(fs.readFileSync('data/converted-deployables.json','utf8'));
assert.equal(deployables.length,50,'All source deployable records retain stable catalog rows');
for(const [id,conversion] of Object.entries(deployableManual)){
 const item=deployables.find((entry)=>entry.id===id);
 assert.ok(item,`${id} retains its deployable row and granting source`);
 assert.ok(item.sourceOwnerId&&item.original&&item.originalName,`${id} retains source ownership and complete original data`);
 assert.equal(item.name,conversion.name,`${id} uses its reviewed name`);
 assert.equal(item.converted.conversionStatus,conversion.reviewStatus==='mechanically_validated'?'complete':'blocked',`${id} reflects its full or partial review state`);
 if(conversion.reviewStatus==='mechanically_validated')assert.deepEqual(item.reviewFlags,[],`${id} has no unresolved conversion flags`);
}
for(const batchId of ['batch_010','batch_014','batch_018','batch_023']){assert.equal(batches[batchId].reviewedIds.length,12,`${batchId} records all individually reviewed deployable IDs`);assert.equal(batches[batchId].sourceIds.length,1,`${batchId} contains one fully validated deployable`);}
for(const [batchId,count] of Object.entries({batch_015:12,batch_016:12,batch_017:14,batch_018:12,batch_019:12,batch_020:12,batch_021:12,batch_022:12,batch_023:12,batch_024:2,batch_025:12,batch_026:12,batch_027:12,batch_028:12,batch_029:12,batch_030:4,batch_031:12,batch_032:12,batch_033:12,batch_034:12,batch_035:12,batch_036:2}))assert.equal(batches[batchId].reviewedIds.length,count,`${batchId} records all reviewed source IDs`);
assert.equal(batches.batch_024.finalRemainder,true,'The last two deployables are recorded as the final category remainder');
assert.equal(batches.batch_030.finalRemainder,true,'The last four Frame Specs are recorded as the final category remainder');
assert.equal(batches.batch_036.finalRemainder,true,'The last two Standard Systems are recorded as the final category remainder');
console.log(`Individually converted nonweapon records validated: ${completed.length}; ${availableLogical.size} distinct Frame Specs available; 0 source IDs changed.`);
