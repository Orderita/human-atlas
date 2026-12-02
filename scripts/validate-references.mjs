import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
const base=new URL('../public/',import.meta.url),read=relative=>fs.readFileSync(new URL(relative,base));
const catalog=JSON.parse(read('models/references.json'));
const provenance=JSON.parse(read('HRA-PROVENANCE.json'));
const records=new Map(provenance.meshes.map(p=>[p.id,p]));let total=0,triangles=0;
assert.equal(catalog.length,9);assert.equal(records.size,447);
const hra=catalog.filter(reference=>reference.atlasUrl.startsWith('/models/hra-'));
assert.equal(hra.length,8);
assert.equal(catalog.filter(reference=>reference.id==='ct-thyroid-s0189').length,1);
for(const reference of hra){
 assert.match(reference.sourceUrl,/^https:\/\/purl\.humanatlas\.io\/ref-organ\//);assert.equal(reference.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
 const atlas=JSON.parse(read(reference.atlasUrl.replace(/^\//,''))),ids=new Set(atlas.parts.map(p=>p.id));assert.equal(ids.size,atlas.parts.length);assert.equal(atlas.parts.length,reference.parts);
 const buffers=atlas.chunks.map(chunk=>{const b=read(chunk.url.replace(/^\//,'')),gz=read(chunk.gzip.replace(/^\//,''));assert.equal(b.length,chunk.bytes);assert.equal(gz.length,chunk.gzipBytes);assert.deepEqual(gunzipSync(gz),b);assert.ok(b.length<25*1024*1024);return b;});
 let count=0;
 for(const part of atlas.parts){
  assert.ok(part.name.trim()&&part.name!=='-');assert.ok(part.sourceNode&&part.sourceUrl);assert.match(part.sourceColor,/^#[0-9a-f]{6}$/i);assert.ok(records.has(part.id));
  const b=buffers[part.chunk],positions=new Float32Array(b.buffer,b.byteOffset+part.positions,part.vertexCount*3),normals=new Int16Array(b.buffer,b.byteOffset+part.normals,part.vertexCount*3),indices=new Uint32Array(b.buffer,b.byteOffset+part.indices,part.indexCount);
  assert.equal(indices.length%3,0);for(const i of indices)assert.ok(i<part.vertexCount);
  for(let i=0;i<positions.length;i++){assert.ok(Number.isFinite(positions[i]));assert.ok(positions[i]>=part.bounds[0][i%3]-1e-6&&positions[i]<=part.bounds[1][i%3]+1e-6);assert.ok(Math.abs(normals[i])<=32767);}
  count+=indices.length/3;total++;
 }
 for(const concept of atlas.concepts){assert.ok(concept.name.trim()&&concept.name!=='-');for(const id of concept.elements)assert.ok(ids.has(id));}
 assert.equal(count,atlas.triangles);triangles+=count;
}
assert.equal(total,447);
console.log(`Official HRA references: ${hra.length} datasets, ${total} traceable primitives, ${triangles} triangles; gzip/raw parity, indices, finite positions/bounds, labels, colors and provenance passed. Independent thyroid reference is checked by test/thyroid-reference.test.mjs.`);
