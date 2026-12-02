import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {Matrix4,Vector3} from 'three';
import {THYROID_SOURCE,sha256,crc32,readThyroidMask,createThyroidMesh,voxelToViewerMeters,boundsOf,meshSignedVolume,redactPublicEvidence} from '../scripts/import-thyroid-reference.mjs';
import {resolveAnatomyName,searchAnatomyConcepts} from '../app/anatomy-localization.js';

const base=new URL('../public/',import.meta.url),read=relative=>fs.readFileSync(new URL(relative,base));
const provenance=JSON.parse(read('THYROID-PROVENANCE.json'));
const catalog=JSON.parse(read('models/references.json'));
const reference=catalog.find(item=>item.id===THYROID_SOURCE.id);
const atlas=JSON.parse(read(reference.atlasUrl.slice(1))),part=atlas.parts[0];
const compressed=read(provenance.artifact.publicPath),mask=readThyroidMask(compressed);
const buffer=read(atlas.chunks[0].url.slice(1));
const positions=new Float32Array(buffer.buffer,buffer.byteOffset+part.positions,part.vertexCount*3);
const normals=new Int16Array(buffer.buffer,buffer.byteOffset+part.normals,part.vertexCount*3);
const indices=new Uint32Array(buffer.buffer,buffer.byteOffset+part.indices,part.indexCount);

test('thyroid input is the exact nonempty licensed official s0189 gland mask',()=>{
 assert.equal(compressed.length,88261);assert.equal(sha256(compressed),THYROID_SOURCE.sha256);assert.equal(crc32(compressed),'3ce1c7a5');
 assert.equal(provenance.source.recordPage,'https://zenodo.org/records/10047292');
 assert.equal(provenance.source.doi,'10.5281/zenodo.10047292');assert.equal(provenance.source.version,'2.0.1');
 assert.equal(provenance.source.licenseId,'cc-by-4.0');assert.equal(provenance.source.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
 assert.deepEqual(provenance.source.creators,[{name:'Jakob Wasserthal',affiliation:'University Hospital Basel'}]);
 assert.match(provenance.attribution,/Jakob Wasserthal/);assert.match(provenance.attribution,/CC BY 4\.0/);
 assert.equal(provenance.artifact.archiveEntry.name,'s0189/segmentations/thyroid_gland.nii.gz');assert.equal(provenance.artifact.archiveEntry.crc32,crc32(compressed));
 assert.deepEqual(mask.dimensions,[254,174,440]);assert.deepEqual(mask.spacing,[1.5,1.5,1.5]);assert.equal(mask.nonzeroVoxels,5892);
 assert.deepEqual(mask.voxelMin,[114,98,404]);assert.deepEqual(mask.voxelMax,[153,120,437]);assert.deepEqual(mask.components,[5892]);assert.equal(mask.touchesImageBoundary,false);
 assert.deepEqual(provenance.nifti.sformAffineRows,mask.affine);assert.equal(mask.sformCode,2);assert.equal(mask.qformCode,0);assert.equal(mask.spatialUnitCode,0);
 assert.equal(provenance.nifti.spatialUnitsInterpretation.unit,'mm');assert.equal(provenance.nifti.spatialUnitsInterpretation.headerUnitsDeclared,false);
 assert.equal(provenance.nifti.spatialUnitsInterpretation.sourceUrl,'https://pmc.ncbi.nlm.nih.gov/articles/PMC10546353/');
 assert.match(provenance.nifti.spatialUnitsInterpretation.statement,/1\.5-mm isotropic/);
 assert.equal(provenance.source.archiveMd5Verified,false);assert.equal(provenance.extraction.centralDirectory.sha256,'ae1a724729594a9e61e4bf4a43c4c48de75bad60531ec95512304e2ea25fba0b');
 assert.deepEqual(provenance.extraction.candidateEntryRange,{start:149591461,end:149597175,bytes:5715});
 assert.equal(provenance.extraction.centralDirectory.end-provenance.extraction.centralDirectory.start+1,provenance.extraction.centralDirectory.bytes);
 assert.match(provenance.extraction.method,/HTTP Range/);
 // A same-header empty mask must never pass as thyroid anatomy.
 const empty=gunzipSync(compressed);empty.fill(0,352);
 assert.throws(()=>readThyroidMask(gzipSync(empty)),/Empty or unexpected thyroid label count/);
});

test('rendered thyroid is a finite closed indexed surface retaining the actual source boundary',()=>{
 assert.equal(atlas.parts.length,1);assert.equal(part.system,'endocrine');assert.equal(part.name,'thyroid gland');assert.equal(part.originalSourceLabel,'thyroid_gland');
 assert.equal(provenance.anatomicalLabel,'thyroid_gland');assert.doesNotMatch(part.name,/cartilage/);
 assert.equal(part.vertexCount,4172);assert.equal(indices.length/3,8340);assert.equal(atlas.triangles,8340);
 assert.equal(indices.length%3,0);assert.ok(positions.every(Number.isFinite));assert.equal(normals.length,positions.length);
 const inverse=new Matrix4().set(...mask.affine.flat()).invert(),translation=provenance.conversion.translationMeters,p=new Vector3();
 const edgeCounts=new Map(),edgeWinding=new Map();
 for(let i=0;i<positions.length;i+=3){
  const viewer=[positions[i]-translation[0],positions[i+1]-translation[1],positions[i+2]-translation[2]];
  // Reverse stage translation, basis and unit conversion, then reverse the
  // original sform. Every actual rendered vertex must lie at an original
  // binary0/1 transition; fake/scaled/rotated/mirrored anatomy cannot pass.
  p.set(-viewer[0]*1000,viewer[2]*1000,viewer[1]*1000).applyMatrix4(inverse);
  const voxel=p.toArray(),rounded=voxel.map(n=>Math.round(n*2)/2);
  rounded.forEach((n,axis)=>assert.ok(Math.abs(n-voxel[axis])<2e-5,'source affine/orientation preserved'));
  const fractional=rounded.map(n=>!Number.isInteger(n));assert.equal(fractional.filter(Boolean).length,1);
  const axis=fractional.indexOf(true),a=rounded.slice(),b=rounded.slice();a[axis]-=.5;b[axis]+=.5;
  const value=v=>mask.data[v[0]+mask.dimensions[0]*(v[1]+mask.dimensions[1]*v[2])];assert.equal(value(a)+value(b),1);
  assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])/32767-1)<.0001);
 }
 for(let i=0;i<indices.length;i+=3){
  const tri=Array.from(indices.subarray(i,i+3));assert.equal(new Set(tri).size,3);
  for(const index of tri)assert.ok(index>=0&&index<part.vertexCount);
  const a=new Vector3().fromArray(positions,tri[0]*3),b=new Vector3().fromArray(positions,tri[1]*3),c=new Vector3().fromArray(positions,tri[2]*3);
  assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-16,'no degenerate triangle');
  for(let e=0;e<3;e++){const a=tri[e],b=tri[(e+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(',');edgeCounts.set(key,(edgeCounts.get(key)||0)+1);edgeWinding.set(key,(edgeWinding.get(key)||0)+(a<b?1:-1));}
 }
 assert.ok([...edgeCounts.values()].every(count=>count===2),'every surface edge is shared by exactly two triangles');
 assert.ok([...edgeWinding.values()].every(count=>count===0),'opposite edge directions give consistent winding');
 assert.equal(part.vertexCount-edgeCounts.size+indices.length/3,2,'single closed genus0 surface');
 const volumeMl=meshSignedVolume(positions,indices)*1e6;assert.ok(volumeMl>15&&volumeMl<25,'positive surface volume near the19.8855mL source-voxel volume');
 assert.equal(volumeMl,provenance.conversion.surfaceVolumeMl);
});

test('physical extent, translation and deterministic extraction preserve affine geometry',()=>{
 const bounds=boundsOf(positions);assert.deepEqual(bounds,part.bounds);assert.deepEqual(bounds,provenance.conversion.boundsMeters);
 assert.ok(Math.abs(bounds[0][0]+bounds[1][0])<1e-8);assert.equal(bounds[0][1],0);assert.ok(Math.abs(bounds[0][2]+bounds[1][2])<1e-8);
 const extent=bounds[0].map((min,axis)=>bounds[1][axis]-min);
 assert.ok(extent[0]>.059&&extent[0]<.062);assert.ok(Math.abs(extent[1]-.051)<1e-7);assert.ok(extent[2]>.034&&extent[2]<.037);
 assert.equal(provenance.conversion.unitScale,.001);assert.deepEqual(provenance.conversion.viewerBasisMatrix,[[-1,0,0],[0,0,1],[0,1,0]]);
 const offset=voxelToViewerMeters([0,0,0],mask.affine),superior=voxelToViewerMeters([0,0,1],mask.affine),right=voxelToViewerMeters([1,0,0],mask.affine);
 assert.ok(superior[1]>offset[1]);assert.ok(right[0]<offset[0]);
 assert.equal(provenance.conversion.smoothing,false);assert.equal(provenance.conversion.decimation,false);assert.equal(provenance.conversion.discardedSourceVoxels,0);
 const regenerated=createThyroidMesh(mask);assert.deepEqual(regenerated.positions,positions);assert.deepEqual(regenerated.normals,normals);assert.deepEqual(regenerated.indices,indices);
 assert.equal(provenance.conversion.clinicalReview,false);assert.match(atlas.scope,/completeness.*not established/);assert.match(atlas.scope,/resolution and annotation uncertainty/i);
});

test('source direction landmarks align with the shared viewer front and patient laterality',()=>{
 // The shared stage looks at the patient from+Z for Front. Its left kidney
 // is+X and right kidney is-X: source anatomical right must therefore move
 // toward viewer-X, while anterior must move toward the Front camera at+Z.
 const rasIdentity=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
 const sourceLandmarks={origin:[0,0,0],right:[1,0,0],anterior:[0,1,0],superior:[0,0,1]};
 const mapped=Object.fromEntries(Object.entries(sourceLandmarks).map(([label,voxel])=>[label,voxelToViewerMeters(voxel,rasIdentity)]));
 assert.ok(mapped.right[0]<mapped.origin[0],'sourceRight→viewerLeft (patient right on screen left)');
 assert.ok(mapped.anterior[2]>mapped.origin[2],'sourceAnterior→viewerFront (+Z)');
 assert.ok(mapped.superior[1]>mapped.origin[1],'sourceSuperior→viewerUp (+Y)');
 const basis=provenance.conversion.viewerBasisMatrix;
 assert.equal(new Matrix4().set(...basis[0],0,...basis[1],0,...basis[2],0,0,0,0,1).determinant(),1,'proper rotation preserves handedness');
 // Independent anatomical landmarks in the actual unchanged base catalogue
 // guard these semantic signs against merely repeating the thyroid formula.
 const body=JSON.parse(read('models/atlas.json'));
 const center=name=>{const p=body.parts.find(part=>part.name.toLowerCase()===name);assert.ok(p,name);return p.bounds[0].map((n,axis)=>(n+p.bounds[1][axis])/2);};
 assert.ok(center('left kidney')[0]>center('right kidney')[0],'patient left is base viewer+X');
 assert.ok(center('body of sternum')[2]>center('first lumbar vertebra')[2],'anterior is base viewer+Z');
});

test('thyroid catalogue and Arabic search preserve gland identity and unreported sex',()=>{
 assert.equal(catalog.length,9);assert.equal(catalog.filter(item=>item.id===THYROID_SOURCE.id).length,1);
 assert.equal(reference.sex,'unspecified');assert.equal(atlas.sex,'unspecified');assert.equal(provenance.patientSex,'unreported');assert.equal(provenance.renderedSex,'unspecified');
 assert.match(reference.scope,/sex is unreported/i);assert.match(reference.scopeAr,/غير مُبلّغ/);
 assert.equal(resolveAnatomyName(part).primary,'الغدة الدرقية');assert.equal(resolveAnatomyName(part).secondary,'thyroid gland');
 for(const query of ['الغدة الدرقية','thyroid gland','درقية'])assert.equal(searchAnatomyConcepts(atlas.concepts,query)[0]?.id,part.id);
 assert.notEqual(resolveAnatomyName('thyroid cartilage').primary,resolveAnatomyName(part).primary);
 assert.ok(atlas.concepts.every(concept=>concept.elements.every(id=>atlas.parts.some(part=>part.id===id))));
});

test('thyroid output hashes, gzip parity and original HRA/BodyParts3D sources remain intact',()=>{
 assert.equal(provenance.artifact.sha256,THYROID_SOURCE.sha256);assert.equal(provenance.conversion.sourceMaskModified,false);
 for(const output of provenance.outputs){const bytes=read(output.path);assert.equal(bytes.length,output.bytes);assert.equal(sha256(bytes),output.sha256);}
 assert.deepEqual(gunzipSync(read(atlas.chunks[0].gzip.slice(1))),buffer);assert.equal(buffer.length,atlas.chunks[0].bytes);assert.equal(read(atlas.chunks[0].gzip.slice(1)).length,atlas.chunks[0].gzipBytes);
 assert.equal(provenance.preservation.hraReferenceCount,8);assert.equal(provenance.preservation.hraPrimitiveCount,447);assert.equal(provenance.preservation.bodyParts3DPartCount,2234);
 const hra=catalog.filter(item=>item.atlasUrl.startsWith('/models/hra-'));assert.equal(hra.length,8);assert.equal(hra.reduce((n,item)=>n+item.parts,0),447);
 assert.equal(sha256(Buffer.from(JSON.stringify(hra))),provenance.preservation.hraCatalogSha256);
 assert.equal(JSON.parse(read('models/atlas.json')).parts.length,2234);
 for(const source of provenance.preservation.files){const bytes=read(source.path);assert.equal(bytes.length,source.bytes);assert.equal(sha256(bytes),source.sha256,source.path);}
});

test('published thyroid provenance recursively removes local absolute paths',()=>{
 const input={absolutePath:'D:\\private\\source.nii.gz',nested:{absolutePath:'D:/private/central.bin',hash:'evidence'},array:[{absolutePath:'C:\\private\\tail.bin',start:123}]};
 assert.deepEqual(redactPublicEvidence(input),{nested:{hash:'evidence'},array:[{start:123}]});
 assert.ok(Object.hasOwn(input,'absolutePath'),'redaction does not mutate private input evidence');
 const inspect=value=>{
  if(Array.isArray(value)){value.forEach(inspect);return;}
  if(value&&typeof value==='object'){for(const [key,item] of Object.entries(value)){assert.notEqual(key,'absolutePath');inspect(item);}return;}
  if(typeof value==='string')assert.doesNotMatch(value,/\b[A-Za-z]:[\\/]|^\\\\/,'no Windows absolute-path strings in the published ledger');
 };
 inspect(provenance);
});
