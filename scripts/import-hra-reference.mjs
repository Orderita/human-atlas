/** Convert licensed official HRA GLBs to the upstream atlas format, preserving
 * every renderable node/primitive and its source identity. No network or secrets.
 * Usage: node scripts/import-hra-reference.mjs OFFICIAL_SOURCE_MANIFEST.json
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifestPath=path.resolve(process.argv[2]??'');
if(!process.argv[2])throw new Error('Supply the reviewed official source manifest.');
const source=JSON.parse(fs.readFileSync(manifestPath,'utf8')),sourceRoot=path.dirname(manifestPath);
const output=path.join(root,'public/models');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const safeName=s=>String(s).replace(/[^a-zA-Z0-9_-]/g,'-');
const labelExceptions={VH_M_right_anterior_basal_bronchus:'right anterior basal bronchus',VH_M_right_apical_bronchus:'right apical bronchus'};
const sourceName=(node,fallback)=>{
 if(labelExceptions[node.name])return labelExceptions[node.name];
 const label=typeof node.extras?.label==='string'?node.extras.label.trim():'';
 if(label&&label!=='-'&&label!=='?')return label;
 return String(node.name??fallback).replace(/^(?:Allen_|VH_[MF]_|Yao_)/,'').replace(/FBXASC032/g,' ').replace(/_/g,' ').replace(/\bL\b/g,'left').replace(/\bR\b/g,'right').replace(/\s+/g,' ').trim();
};
const labels={
 'lung-male':['الرئتان والفصوص','Lungs and lobes','respiratory'],
 'heart-male':['القلب','Heart','cardiac'],
 'liver-male':['الكبد','Liver','digestive'],
 'large-intestine-male':['الأمعاء الغليظة','Large intestine','digestive'],
 'small-intestine-male':['الأمعاء الدقيقة','Small intestine','digestive'],
 'eye-male-left':['العين اليسرى','Left eye','sensory'],
 'eye-male-right':['العين اليمنى','Right eye','sensory'],
 'brain-male':['الدماغ','Brain','nervous'],
};
await MeshoptSimplifier.ready;
const catalog=[],ledger=[];

export function decodeGlb(buffer){
 if(buffer.readUInt32LE(0)!==0x46546c67||buffer.readUInt32LE(4)!==2||buffer.readUInt32LE(8)!==buffer.length)throw new Error('Invalid GLB2 header.');
 let offset=12,doc,binary;
 while(offset<buffer.length){const length=buffer.readUInt32LE(offset),type=buffer.readUInt32LE(offset+4);offset+=8;if(offset+length>buffer.length)throw new Error('Invalid GLB chunk.');
  if(type===0x4e4f534a)doc=JSON.parse(buffer.subarray(offset,offset+length).toString('utf8'));
  if(type===0x004e4942)binary=buffer.subarray(offset,offset+length);offset+=length;
 }
 if(!doc||!binary||doc.buffers?.length!==1||doc.buffers[0].uri)throw new Error('Only self-contained GLB geometry is accepted.');
 if(doc.extensionsRequired?.length)throw new Error('Unsupported required GLB extension: '+doc.extensionsRequired.join(','));
 return {doc,binary};
}
function accessor(doc,binary,index){
 const a=doc.accessors?.[index],v=doc.bufferViews?.[a?.bufferView];
 if(!a||!v||a.sparse||v.buffer!==0)throw new Error('Unsupported accessor.');
 const formats={5120:['getInt8',1],5121:['getUint8',1],5122:['getInt16',2],5123:['getUint16',2],5125:['getUint32',4],5126:['getFloat32',4]};
 const f=formats[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
 if(!f||!width)throw new Error('Unknown accessor format.');
 const start=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??width*f[1],dv=new DataView(binary.buffer,binary.byteOffset,binary.byteLength);
 if(start+(a.count-1)*stride+width*f[1]>binary.length)throw new Error('Accessor exceeds buffer.');
 const values=new Float64Array(a.count*width);
 for(let i=0;i<a.count;i++)for(let k=0;k<width;k++){
  let n=dv[f[0]](start+i*stride+k*f[1],true);
  if(a.normalized&&a.componentType!==5126){const max={5120:127,5121:255,5122:32767,5123:65535,5125:4294967295}[a.componentType];n=a.componentType===5120||a.componentType===5122?Math.max(-1,n/max):n/max;}
  if(!Number.isFinite(n))throw new Error('Non-finite geometry.');values[i*width+k]=n;
 }
 return values;
}
function walkNodes(doc){
 const rows=[],visited=new Set(),stack=new Set();
 function visit(index,parent,parentPath){
  if(stack.has(index))throw new Error('Cyclic scene graph.');stack.add(index);
  const n=doc.nodes[index];if(!n)throw new Error('Missing scene node.');
  const local=n.matrix?new T.Matrix4().fromArray(n.matrix):new T.Matrix4().compose(new T.Vector3().fromArray(n.translation??[0,0,0]),new T.Quaternion().fromArray(n.rotation??[0,0,0,1]),new T.Vector3().fromArray(n.scale??[1,1,1]));
  const world=parent.clone().multiply(local),nodePath=[...parentPath,n.name??String(index)];
  if(n.mesh!==undefined){if(visited.has(index))throw new Error('Instanced scene node needs a distinct identity.');visited.add(index);rows.push({index,node:n,world,nodePath});}
  for(const child of n.children??[])visit(child,world,nodePath);stack.delete(index);
 }
 for(const i of doc.scenes?.[doc.scene??0]?.nodes??[])visit(i,new T.Matrix4(),[]);
 if(!rows.length)throw new Error('No renderable mesh nodes.');return rows;
}

for(const asset of source.assets){
 if(!labels[asset.objectName]||!asset.fullBinary)continue;
 if(asset.license?.licenseUrl!=='https://creativecommons.org/licenses/by/4.0/'||!asset.license.originalAssetDeclaration?.includes('CC BY 4.0'))throw new Error('Unverified asset license.');
 const sourceFile=path.resolve(sourceRoot,asset.fullBinary.path);
 if(!sourceFile.startsWith(sourceRoot+path.sep))throw new Error('Source path escaped reviewed directory.');
 const bytes=fs.readFileSync(sourceFile);
 if(bytes.length!==asset.fullBinary.bytes||sha(bytes)!==asset.fullBinary.sha256)throw new Error('Official source hash mismatch: '+asset.objectName);
 const {doc,binary}=decodeGlb(bytes),rows=walkNodes(doc),converted=[];
 const [labelAr,label,system]=labels[asset.objectName];
 const union=new T.Box3();
 for(const row of rows){
  const sourceMesh=doc.meshes[row.node.mesh];
  for(let pi=0;pi<sourceMesh.primitives.length;pi++){
   const primitive=sourceMesh.primitives[pi];if((primitive.mode??4)!==4)throw new Error('Only triangle primitives supported.');
   if(primitive.targets||row.node.skin!==undefined)throw new Error('Animated/skinned source needs explicit treatment.');
   const sourcePositions=accessor(doc,binary,primitive.attributes.POSITION),positions=new Float32Array(sourcePositions.length),normalMatrix=new T.Matrix3().getNormalMatrix(row.world),v=new T.Vector3();
   for(let i=0;i<positions.length;i+=3){v.fromArray(sourcePositions,i).applyMatrix4(row.world);positions.set(v.toArray(),i);}
   const ind=primitive.indices===undefined?Uint32Array.from({length:positions.length/3},(_,i)=>i):Uint32Array.from(accessor(doc,binary,primitive.indices));
   if(ind.length%3||ind.some(i=>i>=positions.length/3))throw new Error('Invalid triangle index.');
   if(row.world.determinant()<0)for(let i=0;i<ind.length;i+=3)[ind[i+1],ind[i+2]]=[ind[i+2],ind[i+1]];
   let normals;
   if(primitive.attributes.NORMAL!==undefined){const n=accessor(doc,binary,primitive.attributes.NORMAL);normals=new Float32Array(n.length);for(let i=0;i<n.length;i+=3){v.fromArray(n,i).applyMatrix3(normalMatrix).normalize();normals.set(v.toArray(),i);}}
   else{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setIndex(new T.BufferAttribute(ind,1));g.computeVertexNormals();normals=new Float32Array(g.attributes.normal.array);g.dispose();}
   const bbox=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(positions,3));union.union(bbox);
   const name=sourceName(row.node,sourceMesh.name??label);
   const material=doc.materials?.[primitive.material],rgb=material?.pbrMetallicRoughness?.baseColorFactor??[.6,.35,.35];
   const id=`HRA:${asset.objectName}:${row.index}:${pi}`;
   converted.push({id,name,sourceNode:row.nodePath.join('/'),sourceUrl:asset.sourceDataUrl,sourceColor:'#'+new T.Color().setRGB(...rgb.slice(0,3)).getHexString(),originalSourceLabel:row.node.extras?.label,sourceLabelConflict:labelExceptions[row.node.name]?'Source node and crosswalk label differ; display follows the literal node name pending independent anatomical review.':undefined,positions,normals,indices:ind,sourceNodeIndex:row.index,sourceMeshIndex:row.node.mesh,sourcePrimitive:pi});
  }
 }
 // HRA GLTF coordinates are meters/Y-up. Translate only; never claim TARO registration.
 const size=union.getSize(new T.Vector3());if(Math.max(...size.toArray())>5)throw new Error('Unexpected native meter scale; review units before conversion.');
 const shift=new T.Vector3(-(union.min.x+union.max.x)/2,-union.min.y,-(union.min.z+union.max.z)/2);
 let segments=[],length=0,triangles=0;const chunks=[],parts=[],prefix='hra-'+safeName(asset.objectName);
 function append(array){const padding=(4-length%4)%4;if(padding){segments.push(Buffer.alloc(padding));length+=padding;}const offset=length,b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);segments.push(b);length+=b.length;return offset;}
 function flush(){if(!length)return;const b=Buffer.concat(segments),name=`${prefix}-${chunks.length}.bin`,gz=gzipSync(b,{level:9});fs.writeFileSync(path.join(output,name),b);fs.writeFileSync(path.join(output,name+'.gz'),gz);chunks.push({url:'/models/'+name,bytes:b.length,gzip:'/models/'+name+'.gz',gzipBytes:gz.length});segments=[];length=0;}
 for(const mesh of converted){
  // Weld duplicate vertices before bounded 0.2% simplification; retain every part.
  const remap=new Uint32Array(mesh.positions.length/3),map=new Map(),wp=[],wn=[];
  for(let i=0;i<remap.length;i++){const k=mesh.positions.subarray(i*3,i*3+3).join(',');let j=map.get(k);if(j===undefined){j=wp.length/3;map.set(k,j);wp.push(mesh.positions[i*3]+shift.x,mesh.positions[i*3+1]+shift.y,mesh.positions[i*3+2]+shift.z);wn.push(0,0,0);}remap[i]=j;for(let a=0;a<3;a++)wn[j*3+a]+=mesh.normals[i*3+a];}
  const pos=new Float32Array(wp),normals=new Int16Array(wn.length);for(let i=0;i<wn.length;i+=3){const l=Math.hypot(...wn.slice(i,i+3))||1;for(let a=0;a<3;a++)normals[i+a]=Math.round(wn[i+a]/l*32767);}
  const input=Uint32Array.from(mesh.indices,i=>remap[i]);
  const [indices,error]=MeshoptSimplifier.simplify(input,pos,3,Math.min(input.length,Math.max(96,Math.floor(input.length*.3/3)*3)),.002);
  const [compact,count]=MeshoptSimplifier.compactMesh(indices),p=new Float32Array(count*3),n=new Int16Array(count*3);
  for(let old=0;old<compact.length;old++){const next=compact[old];if(next===0xffffffff)continue;p.set(pos.subarray(old*3,old*3+3),next*3);n.set(normals.subarray(old*3,old*3+3),next*3);}
  if(length>4_000_000)flush();const box=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(p,3));
  parts.push({id:mesh.id,name:mesh.name,conceptId:mesh.id,system,sourceColor:mesh.sourceColor,sourceNode:mesh.sourceNode,sourceUrl:mesh.sourceUrl,originalSourceLabel:mesh.originalSourceLabel,sourceLabelConflict:mesh.sourceLabelConflict,chunk:chunks.length,positions:append(p),normals:append(n),indices:append(indices),vertexCount:count,indexCount:indices.length,bounds:[box.min.toArray(),box.max.toArray()]});triangles+=indices.length/3;
  ledger.push({id:mesh.id,name:mesh.name,originalSourceLabel:mesh.originalSourceLabel,sourceLabelConflict:mesh.sourceLabelConflict,nodePath:mesh.sourceNode,nodeIndex:mesh.sourceNodeIndex,meshIndex:mesh.sourceMeshIndex,primitive:mesh.sourcePrimitive,sourceDataUrl:asset.sourceDataUrl,sourceFileUrl:asset.fileUrl,sourceSha256:asset.fullBinary.sha256,version:asset.version,license:'CC BY 4.0',licenseUrl:asset.license.licenseUrl,adaptations:{nativeWorldMatricesApplied:true,translationMeters:shift.toArray(),simplificationMaximumRelativeError:.002,reportedRelativeError:error,normals:'normalized signed16',sourceMaterialColor:mesh.sourceColor,clinicalReview:false}});
 }
 flush();
 const concepts=parts.map(p=>({id:p.id,name:p.name,elements:[p.id]}));
 // Preserve compound source-node membership, including an explicit whole-organ selection.
 for(const row of rows){const members=parts.filter(p=>p.sourceNode===row.nodePath.join('/')||p.sourceNode.startsWith(row.nodePath.join('/')+'/')).map(p=>p.id);if(members.length>1)concepts.push({id:`HRA:${asset.objectName}:group:${row.index}`,name:sourceName(row.node,label),elements:members});}
 concepts.unshift({id:`HRA:${asset.objectName}:whole`,name:label,elements:parts.map(p=>p.id)});
 const scope='Official HRA reference; source-specific anatomy. Translated to its own stage, not registered onto the BodyParts3D TARO body. '+(asset.objectName==='brain-male'?'Mirrored Allen-derived and resized reference, not an individual whole-brain scan.':'');
 const atlas={version:`HRA ${asset.objectName} ${asset.version}`,sex:'male',source:asset.sourceDataUrl,scope,parts,concepts,chunks,triangles};
 const atlasName=prefix+'-atlas.json';fs.writeFileSync(path.join(output,atlasName),JSON.stringify(atlas));
 catalog.push({id:asset.objectName,labelAr,label,atlasUrl:'/models/'+atlasName,scopeAr:'مرجع HRA مستقل. لم يُحاذَ على جسم BodyParts3D، ولا يُعد صورة تشريحية لشخص بعينه.',scope,sourceUrl:asset.sourceDataUrl,licenseUrl:asset.license.licenseUrl,sex:'male',parts:parts.length,bytes:chunks.reduce((n,c)=>n+c.gzipBytes,0)});
 console.log(`${asset.objectName}: ${parts.length} parts, ${triangles} triangles, ${catalog.at(-1).bytes} gzip bytes`);
}
if(!catalog.length)throw new Error('No reviewed full official assets to import.');
fs.writeFileSync(path.join(output,'references.json'),JSON.stringify(catalog,null,2)+'\n');
fs.writeFileSync(path.join(root,'public/HRA-PROVENANCE.json'),JSON.stringify({schemaVersion:1,sourceManifestSha256:sha(fs.readFileSync(manifestPath)),policy:'Official versioned HRA sources only. Every rendered primitive has its own record. No live site scraping. No TARO registration claim.',assets:source.assets.filter(a=>labels[a.objectName]&&a.fullBinary),meshes:ledger},null,2)+'\n');
console.log(`Imported ${catalog.length} separate official references and ${ledger.length} traceable primitives.`);
