import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {stripTypeScriptTypes} from 'node:module';
const load=async file=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(fs.readFileSync(new URL(file,import.meta.url),'utf8'),{mode:'strip'})).toString('base64'));
const {adaptAtlasMetadata,BODY_PARTS_3D_SYSTEM_CORRECTIONS}=await load('./atlas-metadata.ts');
const {getPartMotion}=await load('./anatomy-motion.ts');

const models=new URL('../public/models/',import.meta.url);
const atlasFile=new URL('atlas.json',models);
const originalBytes=fs.readFileSync(atlasFile);
const originalHash=createHash('sha256').update(originalBytes).digest('hex');
const loadAtlas=()=>JSON.parse(originalBytes.toString('utf8'));
const expected=new Map([
 ['FJ1730',['FMA78454','Third ventricle']],
 ['FJ1731',['FMA78469','Fourth ventricle']],
 ['FJ1752',['FMA75351','Interventricular foramen']],
 ['FJ1767',['FMA78450','Left lateral ventricle']],
 ['FJ1814',['FMA78449','Right lateral ventricle']],
]);
const counts=atlas=>Object.fromEntries([...new Set(atlas.parts.map(part=>part.system))].map(system=>[system,atlas.parts.filter(part=>part.system===system).length]));

test('corrects only five verified display systems and preserves raw atlas identities and geometry',()=>{
 const raw=loadAtlas(),before=JSON.stringify(raw),adapted=adaptAtlasMetadata(raw);
 assert.notStrictEqual(adapted,raw);
 assert.equal(raw.parts.length,2234);
 assert.equal(adapted.parts.length,2234);
 assert.equal(adapted.concepts.length,3432);
 assert.equal(new Set(adapted.parts.map(part=>part.id)).size,2234);
 assert.deepEqual(BODY_PARTS_3D_SYSTEM_CORRECTIONS.map(entry=>[entry.id,[entry.conceptId,entry.name]]),[...expected]);
 const {parts:rawParts,...rawMetadata}=raw,{parts:adaptedParts,...adaptedMetadata}=adapted;
 assert.deepEqual(adaptedMetadata,rawMetadata);
 assert.strictEqual(adapted.concepts,raw.concepts);
 assert.strictEqual(adapted.chunks,raw.chunks);
 for(let i=0;i<rawParts.length;i++){
  const source=rawParts[i],part=adaptedParts[i],signature=expected.get(source.id);
  if(!signature){assert.strictEqual(part,source);continue;}
  assert.equal(source.system,'cardiac');
  assert.deepEqual([part.conceptId,part.name],signature);
  assert.equal(part.sourceSystem,'cardiac');
  assert.equal(part.system,'nervous');
  const {sourceSystem,system,...untouched}=part;
  assert.deepEqual({...untouched,system:sourceSystem},source);
 }
 const originalCounts=counts(raw);
 assert.equal(originalCounts.cardiac,23);
 assert.equal(originalCounts.nervous,139);
 assert.deepEqual(counts(adapted),{...originalCounts,cardiac:18,nervous:144});
 assert.equal(JSON.stringify(raw),before);
 assert.equal(createHash('sha256').update(fs.readFileSync(atlasFile)).digest('hex'),originalHash);
 assert.strictEqual(adaptAtlasMetadata(adapted),adapted,'normalization is idempotent');
});

test('brain concepts resolve their first selected mesh to nervous and cardiac ventricles stay cardiac',()=>{
 const adapted=adaptAtlasMetadata(loadAtlas()),parts=new Map(adapted.parts.map(part=>[part.id,part]));
 for(const id of ['FMA50801','FMA7157','FMA78447','FMA78448','FMA242675','FMA75351']){
  const concept=adapted.concepts.find(concept=>concept.id===id);
  assert.ok(concept,id);
  assert.equal(parts.get(concept.elements[0]).system,'nervous',`${id}: detail-panel system`);
 }
 for(const id of ['FJ2422','FJ2423','FJ2428'])assert.equal(parts.get(id).system,'cardiac',id);
 assert.equal(parts.get('FJ1738').system,'nervous','unaffected cerebral aqueduct stays nervous');
 for(const id of expected.keys()){
  const part=parts.get(id);
  for(const motion of ['heartbeat','blood-flow']){
   assert.deepEqual(getPartMotion(part,{motion,age:30,time:.25,reducedMotion:false}),{translation:[0,0,0],scale:1,signal:0},`${id}: no cardiac motion`);
  }
 }
 const heart=parts.get('FJ2422');
 assert.ok(getPartMotion(heart,{motion:'heartbeat',age:30,time:.25,reducedMotion:false}).scale<1);
});

test('independent HRA catalogues pass through unchanged',()=>{
 const files=fs.readdirSync(models).filter(name=>/^hra-.*-atlas\.json$/.test(name));
 assert.equal(files.length,8);
 for(const file of files){
  const raw=JSON.parse(fs.readFileSync(new URL(file,models),'utf8')),before=JSON.stringify(raw);
  assert.strictEqual(adaptAtlasMetadata(raw),raw,file);
  assert.equal(JSON.stringify(raw),before,file);
 }
});

test('upstream source, identity, membership, and system drift fail visibly without partial mutation',()=>{
 for(const [field,value] of [['source','Different source'],['source',undefined],['version','BodyParts3D 4.1']]){
  const raw=loadAtlas();raw[field]=value;
  assert.throws(()=>adaptAtlasMetadata(raw),/metadata correction could not be applied: The source\/version signature changed/);
 }
 for(const id of expected.keys()){
  for(const [field,value] of [['conceptId','FMA0'],['name','Unexpected source label'],['system','nervous'],['sourceSystem','nervous']]){
   const raw=loadAtlas();raw.parts.find(part=>part.id===id)[field]=value;
   const before=JSON.stringify(raw);
   assert.throws(()=>adaptAtlasMetadata(raw),new RegExp(`signature for ${id} changed`));
   assert.equal(JSON.stringify(raw),before);
  }
  const missing=loadAtlas();missing.parts=missing.parts.filter(part=>part.id!==id);
  assert.throws(()=>adaptAtlasMetadata(missing),new RegExp(`Expected one ${id}; found 0`));
  const duplicate=loadAtlas();duplicate.parts.push({...duplicate.parts.find(part=>part.id===id)});
  assert.throws(()=>adaptAtlasMetadata(duplicate),new RegExp(`Expected one ${id}; found 2`));
 }
});
