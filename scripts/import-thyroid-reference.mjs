/**
 * Offline, source-locked TotalSegmentator s0189 thyroid-gland conversion.
 * Usage: node scripts/import-thyroid-reference.mjs REVIEWED_s0189-manifest.json
 * No downloads, inference, source-mask edits, smoothing, decimation or registration.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {BufferAttribute,BufferGeometry,MeshBasicMaterial} from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';

const root=fileURLToPath(new URL('../',import.meta.url));
export const THYROID_SOURCE=Object.freeze({
 id:'ct-thyroid-s0189',caseId:'s0189',label:'thyroid_gland',bytes:88261,
 sha256:'34bd5856b80c6da0780f07ca88814acf4772a58bf024ab12f897dcbaba6c1993',crc32:'3ce1c7a5',
 archiveEntry:'s0189/segmentations/thyroid_gland.nii.gz',nonzeroVoxels:5892,
 dimensions:[254,174,440],voxelMin:[114,98,404],voxelMax:[153,120,437],
 sourceUrl:'https://zenodo.org/records/10047292',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
});
export const sha256=b=>crypto.createHash('sha256').update(b).digest('hex');
export function crc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return ((crc^0xffffffff)>>>0).toString(16).padStart(8,'0');
}
function invariant(ok,message){if(!ok)throw new Error(message);}
function equalArray(a,b){return JSON.stringify(a)===JSON.stringify(b);}

/** Read the exact NIfTI-1 uint8 scalar image, retaining its sform and unit code. */
export function readThyroidMask(compressed){
 const raw=gunzipSync(compressed);
 invariant(raw.readInt32LE(0)===348&&raw.toString('ascii',344,348)==='n+1\0','Expected little-endian single-file NIfTI-1.');
 invariant(raw.readInt16LE(40)===3&&raw.readInt16LE(70)===2&&raw.readInt16LE(72)===8,'Expected a 3D uint8 segmentation.');
 const dimensions=[0,1,2].map(i=>raw.readInt16LE(42+i*2));
 invariant(equalArray(dimensions,THYROID_SOURCE.dimensions),'Unexpected source dimensions.');
 const offset=raw.readFloatLE(108),voxelCount=dimensions.reduce((a,b)=>a*b,1);
 invariant(Number.isInteger(offset)&&offset>=352&&offset+voxelCount===raw.length,'Unexpected NIfTI payload length/offset.');
 const slope=raw.readFloatLE(112),intercept=raw.readFloatLE(116);
 invariant((slope===0||slope===1)&&intercept===0,'Scaled segmentation values require explicit review.');
 const spacing=[0,1,2].map(i=>raw.readFloatLE(80+i*4));
 invariant(spacing.every(n=>n===1.5),'Unexpected source spacing.');
 const qformCode=raw.readInt16LE(252),sformCode=raw.readInt16LE(254),spatialUnitCode=raw[123]&7;
 invariant(qformCode===0&&sformCode===2&&spatialUnitCode===0,'Unexpected spatial metadata.');
 const affine=[0,1,2].map(row=>[0,1,2,3].map(col=>raw.readFloatLE(280+row*16+col*4)));
 affine.push([0,0,0,1]);
 invariant(affine.flat().every(Number.isFinite),'Non-finite NIfTI affine.');
 const data=raw.subarray(offset,offset+voxelCount),voxelMin=[Infinity,Infinity,Infinity],voxelMax=[-Infinity,-Infinity,-Infinity];
 let nonzeroVoxels=0,touchesImageBoundary=false;
 const [nx,ny,nz]=dimensions;
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const value=data[x+nx*(y+ny*z)];invariant(value===0||value===1,'Segmentation is not binary.');
  if(!value)continue;
  nonzeroVoxels++;for(const [axis,n] of [x,y,z].entries()){voxelMin[axis]=Math.min(voxelMin[axis],n);voxelMax[axis]=Math.max(voxelMax[axis],n);}
  if(x===0||y===0||z===0||x===nx-1||y===ny-1||z===nz-1)touchesImageBoundary=true;
 }
 invariant(nonzeroVoxels===THYROID_SOURCE.nonzeroVoxels,'Empty or unexpected thyroid label count.');
 invariant(equalArray(voxelMin,THYROID_SOURCE.voxelMin)&&equalArray(voxelMax,THYROID_SOURCE.voxelMax)&&!touchesImageBoundary,'Unexpected or boundary-truncated source label.');
 // Six-connected components are checked on the complete source, never just a crop.
 const visited=new Uint8Array(data.length),components=[];
 for(let seed=0;seed<data.length;seed++)if(data[seed]&&!visited[seed]){
  const queue=[seed];visited[seed]=1;
  for(let head=0;head<queue.length;head++){
   const i=queue[head],x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/(nx*ny));
   for(const [next,valid] of [[i-1,x>0],[i+1,x<nx-1],[i-nx,y>0],[i+nx,y<ny-1],[i-nx*ny,z>0],[i+nx*ny,z<nz-1]])if(valid&&data[next]&&!visited[next]){visited[next]=1;queue.push(next);}
  }
  components.push(queue.length);
 }
 invariant(equalArray(components,[5892]),'Expected the reviewed single connected label.');
 return {data,dimensions,spacing,affine,qformCode,sformCode,spatialUnitCode,nonzeroVoxels,voxelMin,voxelMax,touchesImageBoundary,components};
}

/** Apply the original sform, then a declared change of coordinate basis only. */
export function voxelToViewerMeters(voxel,affine){
 const ras=affine.slice(0,3).map(row=>row[3]+row[0]*voxel[0]+row[1]*voxel[1]+row[2]*voxel[2]);
 // NIfTI RAS: right/anterior/superior. The shared viewer's +Z front camera
 // faces the patient's anterior, and +X is the patient's left (as in its
 // BodyParts3D stage). The proper right-handed [-R,S,A] basis aligns those
 // semantic directions, including source obliquity. This is a coordinate
 // convention change, equivalent to rotating [R,S,-A] by180 degrees about Y;
 // its determinant is+1, so there is no reflection or anatomical registration.
 return [-ras[0]/1000,ras[2]/1000,ras[1]/1000];
}
export function boundsOf(positions){
 const bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
 for(let i=0;i<positions.length;i++){const axis=i%3;bounds[0][axis]=Math.min(bounds[0][axis],positions[i]);bounds[1][axis]=Math.max(bounds[1][axis],positions[i]);}
 return bounds;
}
export function meshSignedVolume(positions,indices){
 let volume=0;
 for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  volume+=(positions[a]*(positions[b+1]*positions[c+2]-positions[b+2]*positions[c+1])+positions[a+1]*(positions[b+2]*positions[c]-positions[b]*positions[c+2])+positions[a+2]*(positions[b]*positions[c+1]-positions[b+1]*positions[c]))/6;
 }
 return volume;
}

/** Exact binary 0.5 isosurface. Retain all components and all generated triangles. */
export function createThyroidMesh(mask){
 const margin=3,origin=mask.voxelMin.map(n=>n-margin),resolution=Math.max(...mask.voxelMax.map((n,i)=>n-mask.voxelMin[i]+1))+margin*2;
 const maxPolyCount=mask.nonzeroVoxels*12,material=new MeshBasicMaterial(),mc=new MarchingCubes(resolution,material,false,false,maxPolyCount);
 mc.isolation=.5;
 const [nx,ny]=mask.dimensions;
 for(let z=mask.voxelMin[2];z<=mask.voxelMax[2];z++)for(let y=mask.voxelMin[1];y<=mask.voxelMax[1];y++)for(let x=mask.voxelMin[0];x<=mask.voxelMax[0];x++){
  mc.field[x-origin[0]+resolution*(y-origin[1]+resolution*(z-origin[2]))]=mask.data[x+nx*(y+ny*z)];
 }
 mc.update();
 invariant(mc.count>0&&mc.count%3===0&&mc.count/3<=maxPolyCount,'Invalid/truncated marching-cubes result.');
 const vertices=[],indices=[],weld=new Map(),rawPositions=mc.geometry.getAttribute('position').array;
 for(let i=0;i<mc.count;i++){
  // Binary interpolation only creates integer/half-integer voxel positions;
  // remove the temporary normalized-grid Float32 roundoff, not source detail.
  const voxel=[0,1,2].map(axis=>Math.round((rawPositions[i*3+axis]*resolution/2+resolution/2+origin[axis])*2)/2),key=voxel.join(',');
  let index=weld.get(key);
  if(index===undefined){index=vertices.length/3;weld.set(key,index);vertices.push(...voxelToViewerMeters(voxel,mask.affine));}
  indices.push(index);
 }
 mc.geometry.dispose();material.dispose();
 const sourceBounds=boundsOf(vertices),translationMeters=[-(sourceBounds[0][0]+sourceBounds[1][0])/2,-sourceBounds[0][1],-(sourceBounds[0][2]+sourceBounds[1][2])/2];
 const positions=Float32Array.from(vertices,(n,i)=>n+translationMeters[i%3]),indexArray=Uint32Array.from(indices);
 let windingReversed=false;
 if(meshSignedVolume(positions,indexArray)<0){for(let i=0;i<indexArray.length;i+=3)[indexArray[i+1],indexArray[i+2]]=[indexArray[i+2],indexArray[i+1]];windingReversed=true;}
 const geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(positions,3));geometry.setIndex(new BufferAttribute(indexArray,1));geometry.computeVertexNormals();
 const normals=Int16Array.from(geometry.getAttribute('normal').array,n=>Math.round(n*32767));geometry.dispose();
 invariant(positions.every(Number.isFinite)&&positions.length>0,'Invalid mesh positions.');
 return {positions,normals,indices:indexArray,bounds:boundsOf(positions),sourceBoundsMeters:sourceBounds,translationMeters,windingReversed,resolution,cropOrigin:origin};
}

function packedGeometry(mesh){
 const segments=[];let bytes=0;const offsets={};
 for(const key of ['positions','normals','indices']){
  const padding=(4-bytes%4)%4;if(padding){segments.push(Buffer.alloc(padding));bytes+=padding;}
  offsets[key]=bytes;const array=mesh[key],segment=Buffer.from(array.buffer,array.byteOffset,array.byteLength);segments.push(segment);bytes+=segment.length;
 }
 return {bytes:Buffer.concat(segments),offsets};
}
/** Public evidence retains hashes/ranges but never local filesystem paths. */
export function redactPublicEvidence(value){
 if(Array.isArray(value))return value.map(redactPublicEvidence);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key])=>key!=='absolutePath').map(([key,item])=>[key,redactPublicEvidence(item)]));
 return value;
}
function guardReviewedEvidence(manifest,compressed){
 invariant(manifest.source?.recordPage===THYROID_SOURCE.sourceUrl&&manifest.source?.licenseId==='cc-by-4.0'&&manifest.source.licenseUrl===THYROID_SOURCE.licenseUrl,'Reviewed official source/license evidence is required.');
 invariant(manifest.artifact?.sha256===THYROID_SOURCE.sha256&&manifest.artifact.crc32===THYROID_SOURCE.crc32&&manifest.artifact.archiveEntry?.name===THYROID_SOURCE.archiveEntry,'Unexpected reviewed source entry.');
 invariant(manifest.artifact.bytes===THYROID_SOURCE.bytes&&compressed.length===THYROID_SOURCE.bytes&&sha256(compressed)===THYROID_SOURCE.sha256&&crc32(compressed)===THYROID_SOURCE.crc32,'Source file failed length/SHA256/ZIP CRC32 verification.');
 invariant(manifest.nifti?.spatialUnitsInterpretation?.unit==='mm'&&manifest.nifti.spatialUnitsInterpretation.headerUnitsDeclared===false&&/^https:\/\//.test(manifest.nifti.spatialUnitsInterpretation.sourceUrl),'Reviewed contextual physical-unit evidence is required (NIfTI unit code is 0).');
 invariant(manifest.extraction?.centralDirectory?.sha256&&manifest.extraction?.candidateEntryRange?.start===149591461&&manifest.source.archiveMd5Verified===false,'Reviewed partial-archive evidence is required.');
 invariant(manifest.source.creators?.length>0&&manifest.source.creators.every(author=>author.name),'Attribution creators are required.');
}

export function importThyroidReference(manifestPath){
 const manifestBytes=fs.readFileSync(manifestPath),manifest=JSON.parse(manifestBytes),sourceFile=manifest.artifact?.absolutePath;
 invariant(typeof sourceFile==='string','Reviewed source path is required.');
 const compressed=fs.readFileSync(sourceFile);guardReviewedEvidence(manifest,compressed);
 const mask=readThyroidMask(compressed);
 invariant(equalArray(mask.affine,manifest.nifti.sformAffineRows),'Reviewed affine differs from the actual source.');
 const output=path.join(root,'public/models'),catalogPath=path.join(output,'references.json'),catalog=JSON.parse(fs.readFileSync(catalogPath,'utf8'));
 const hra=catalog.filter(reference=>reference.atlasUrl.startsWith('/models/hra-'));
 invariant(hra.length===8&&catalog.filter(reference=>reference.id!==THYROID_SOURCE.id).length===8,'Expected exactly eight existing HRA references.');
 invariant(hra.reduce((total,reference)=>total+reference.parts,0)===447,'The original HRA source set changed.');
 const bodyAtlas=JSON.parse(fs.readFileSync(path.join(output,'atlas.json'),'utf8'));
 invariant(bodyAtlas.parts.length===2234,'The original BodyParts3D source set changed.');
 const preservedPaths=['models/atlas.json',...bodyAtlas.chunks.flatMap(chunk=>[chunk.url.slice(1),...(chunk.gzip?[chunk.gzip.slice(1)]:[])]),'HRA-PROVENANCE.json',...hra.flatMap(reference=>{
  const atlas=JSON.parse(fs.readFileSync(path.join(root,'public',reference.atlasUrl),'utf8'));
  return [reference.atlasUrl.slice(1),...atlas.chunks.flatMap(chunk=>[chunk.url.slice(1),chunk.gzip.slice(1)])];
 })];
 const preservedFiles=preservedPaths.map(relative=>{const bytes=fs.readFileSync(path.join(root,'public',relative));return {path:relative,bytes:bytes.length,sha256:sha256(bytes)};});
 const mesh=createThyroidMesh(mask),packed=packedGeometry(mesh),gz=gzipSync(packed.bytes,{level:9}),prefix=THYROID_SOURCE.id,partId='TotalSegmentator:s0189:thyroid_gland';
 const sourceAsset=`${prefix}-source.nii.gz`,atlasName=`${prefix}-atlas.json`,binName=`${prefix}-0.bin`;
 const scope='Independent thyroid gland reference from the TotalSegmentator v2.0.1 case s0189 CT segmentation. Patient sex is unreported. Source sform and anatomical directions are preserved with a declared RAS-to-Y-up coordinate basis and millimeters-to-meters conversion, then translation only onto its own stage; no BodyParts3D registration. Binary 1.5-mm segmentation surface, with no smoothing or decimation; resolution and annotation uncertainty remain. No label touches the image boundary, but full anatomical completeness, normality and clinical precision are not established. Educational use only.';
 const scopeAr='مرجع مستقل للغدة الدرقية من قناع تجزئة CT للحالة s0189 في TotalSegmentator. جنس الحالة غير مُبلّغ عنه. سطح مشتق من قناع بدقة 1.5 مم، بلا تنعيم أو اختزال للمضلعات، مع بقاء حدود الدقة والتجزئة. لم يُحاذَ على جسم BodyParts3D. لا يلامس القناع حدود الصورة، لكن لا يثبت ذلك الاكتمال التشريحي أو السلامة أو الدقة السريرية. للاستخدام التعليمي فقط.';
 const part={id:partId,name:'thyroid gland',conceptId:partId,system:'endocrine',sourceColor:'#b98d8b',sourceNode:THYROID_SOURCE.archiveEntry,sourceUrl:THYROID_SOURCE.sourceUrl,originalSourceLabel:'thyroid_gland',chunk:0,...packed.offsets,vertexCount:mesh.positions.length/3,indexCount:mesh.indices.length,bounds:mesh.bounds};
 const atlas={version:'TotalSegmentator v2.0.1 s0189 thyroid gland',sex:'unspecified',source:THYROID_SOURCE.sourceUrl,scope,parts:[part],concepts:[{id:partId,name:'thyroid gland',elements:[partId]}],chunks:[{url:`/models/${binName}`,bytes:packed.bytes.length,gzip:`/models/${binName}.gz`,gzipBytes:gz.length}],triangles:mesh.indices.length/3};
 const reference={id:prefix,labelAr:'الغدة الدرقية',label:'Thyroid gland',atlasUrl:`/models/${atlasName}`,scopeAr,scope,sourceUrl:THYROID_SOURCE.sourceUrl,licenseUrl:THYROID_SOURCE.licenseUrl,sex:'unspecified',parts:1,bytes:gz.length};
 const atlasBytes=Buffer.from(JSON.stringify(atlas));
 const provenance=redactPublicEvidence({
  schemaVersion:1,kind:'independent-ct-thyroid-gland-reference',id:prefix,anatomicalLabel:'thyroid_gland',patientSex:'unreported',renderedSex:'unspecified',
  attribution:`Thyroid-gland segmentation, case s0189, TotalSegmentator dataset v2.0.1. ${manifest.source.creators.map(author=>author.name).join('; ')}. DOI ${manifest.source.doi}. CC BY 4.0. Adapted as an unsmoothed, undecimated 0.5 isosurface with the original sform, declared coordinate-basis/unit conversion, stage translation and recomputed normals.`,
  source:manifest.source,artifact:{...manifest.artifact,publicPath:`models/${sourceAsset}`},nifti:manifest.nifti,extraction:manifest.extraction,
  reviewedManifest:{sha256:sha256(manifestBytes),fileName:path.basename(manifestPath)},
  conversion:{
   script:'scripts/import-thyroid-reference.mjs',sourceMaskModified:false,algorithm:'Three.js MarchingCubes, binary 0.5 isosurface',algorithmDependency:{name:'three',version:'0.159.0',license:'MIT',source:'https://github.com/mrdoob/three.js/blob/r159/examples/jsm/objects/MarchingCubes.js'},
   croppedWithZeroMarginVoxels:3,cropOrigin:mesh.cropOrigin,cropResolution:mesh.resolution,sourceComponentsRetained:1,discardedSourceVoxels:0,
   affine:mask.affine,sourceCoordinates:'NIfTI RAS: +X right, +Y anterior, +Z superior',viewerBasis:'[-R,S,A]; +X patient left, +Y superior, +Z anterior toward the shared viewer Front camera; proper right-handed basis conversion (determinant+1), not a reflection',viewerBasisMatrix:[[-1,0,0],[0,0,1],[0,1,0]],
   sourceSpatialUnitCode:0,physicalUnitsInterpretation:manifest.nifti.spatialUnitsInterpretation,unitScale:.001,translationMeters:mesh.translationMeters,stagePlacement:'Center X/Z, base Y=0. Translation only after coordinate convention/unit conversion; no registration to any other dataset.',
   sourceSurfaceBoundsMeters:mesh.sourceBoundsMeters,boundsMeters:mesh.bounds,smoothing:false,decimation:false,windingReversed:mesh.windingReversed,normals:'Recomputed surface vertex normals, normalized signed16',
   vertexCount:part.vertexCount,triangles:atlas.triangles,surfaceVolumeMl:meshSignedVolume(mesh.positions,mesh.indices)*1e6,clinicalReview:false,
  },
  preservation:{hraReferenceCount:8,hraPrimitiveCount:447,hraCatalogSha256:sha256(Buffer.from(JSON.stringify(hra))),bodyParts3DPartCount:2234,files:preservedFiles},
  outputs:[{path:`models/${atlasName}`,bytes:atlasBytes.length,sha256:sha256(atlasBytes)},{path:`models/${binName}`,bytes:packed.bytes.length,sha256:sha256(packed.bytes)},{path:`models/${binName}.gz`,bytes:gz.length,sha256:sha256(gz)}],
  limitations:[...manifest.limitations,'NIfTI spatial-unit code is unknown (0); millimeters are a reviewed contextual interpretation from the primary dataset paper and matching 1.5 isotropic header spacing.','CT segmentation annotation and 1.5-mm sampling constrain detail; the interpolated surface is an approximation and not a clinical measurement.','No smoothing, decimation, left/right mirroring, synthetic lobes, inferred replacement anatomy, or thyroid cartilage was used.','Patient sex is unreported; the gland is not represented as male anatomy.','No label touching the image boundary is a data check, not proof of full anatomical completeness or normality.'],
 });
 // All source/evidence and geometry checks precede writes. Touch only this
 // independent reference and append/update its one catalogue entry.
 fs.writeFileSync(path.join(output,sourceAsset),compressed);fs.writeFileSync(path.join(output,binName),packed.bytes);fs.writeFileSync(path.join(output,binName+'.gz'),gz);fs.writeFileSync(path.join(output,atlasName),atlasBytes);
 fs.writeFileSync(path.join(root,'public/THYROID-PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
 fs.writeFileSync(catalogPath,JSON.stringify([...catalog.filter(entry=>entry.id!==prefix),reference],null,2)+'\n');
 invariant(sha256(fs.readFileSync(sourceFile))===THYROID_SOURCE.sha256,'Original source changed unexpectedly.');
 invariant(sha256(fs.readFileSync(manifestPath))===sha256(manifestBytes),'External source manifest changed unexpectedly.');
 for(const file of preservedFiles)invariant(sha256(fs.readFileSync(path.join(root,'public',file.path)))===file.sha256,'Existing source changed: '+file.path);
 return {id:prefix,sourceVoxels:mask.nonzeroVoxels,vertices:part.vertexCount,triangles:atlas.triangles,boundsMeters:mesh.bounds,rawBytes:packed.bytes.length,gzipBytes:gz.length,sourceSha256:THYROID_SOURCE.sha256,preservedFiles:preservedFiles.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 invariant(process.argv[2],'Supply the reviewed s0189 source manifest.');
 console.log(JSON.stringify(importThyroidReference(path.resolve(process.argv[2])),null,2));
}
