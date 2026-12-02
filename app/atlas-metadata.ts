import type {Atlas,Part,SystemId} from './anatomy';

const SOURCE='BodyParts3D';
const VERSION='BodyParts3D 4.0';

/**
 * Editorial display-system corrections for the inherited BodyParts3D catalogue.
 * These exact source identities describe the brain ventricular system, despite
 * the inherited cardiac display layer. This is an explicit correction ledger,
 * not a name/substring classifier or a change to the source anatomy ontology.
 * Never rewrite the public atlas, source labels, concept membership, or buffers.
 */
export const BODY_PARTS_3D_SYSTEM_CORRECTIONS=Object.freeze([
 {id:'FJ1730',conceptId:'FMA78454',name:'Third ventricle',sourceSystem:'cardiac',system:'nervous'},
 {id:'FJ1731',conceptId:'FMA78469',name:'Fourth ventricle',sourceSystem:'cardiac',system:'nervous'},
 {id:'FJ1752',conceptId:'FMA75351',name:'Interventricular foramen',sourceSystem:'cardiac',system:'nervous'},
 {id:'FJ1767',conceptId:'FMA78450',name:'Left lateral ventricle',sourceSystem:'cardiac',system:'nervous'},
 {id:'FJ1814',conceptId:'FMA78449',name:'Right lateral ventricle',sourceSystem:'cardiac',system:'nervous'},
].map(entry=>Object.freeze(entry)));

export type AdaptedPart=Part & {sourceSystem?:SystemId};
export type AdaptedAtlas=Omit<Atlas,'parts'> & {parts:AdaptedPart[]};

function correctionError(detail:string):never {
 throw new Error(`BodyParts3D metadata correction could not be applied: ${detail} Review the source catalogue and correction ledger.`);
}

/** Normalize once at the loading boundary so every viewer consumer agrees. */
export function adaptAtlasMetadata(atlas:Atlas):AdaptedAtlas {
 // HRA and other independent reference catalogues retain their own metadata.
 if(atlas.source!==SOURCE&&atlas.version!==VERSION)return atlas;
 if(atlas.source!==SOURCE||atlas.version!==VERSION)correctionError('The source/version signature changed.');

 const corrections=new Map(BODY_PARTS_3D_SYSTEM_CORRECTIONS.map(entry=>[entry.id,entry]));
 let needsCorrection=false;
 // Validate the whole ledger before creating a corrected view. Source drift
 // reaches the existing catalogue-load error UI instead of silently guessing.
 for(const correction of corrections.values()){
  const matches=atlas.parts.filter(part=>part.id===correction.id);
  if(matches.length!==1)correctionError(`Expected one ${correction.id}; found ${matches.length}.`);
  const part=matches[0] as AdaptedPart;
  if(part.conceptId!==correction.conceptId||part.name!==correction.name){
   correctionError(`The identity signature for ${correction.id} changed.`);
  }
  const original=part.system===correction.sourceSystem&&part.sourceSystem===undefined;
  const adapted=part.system===correction.system&&part.sourceSystem===correction.sourceSystem;
  if(!original&&!adapted)correctionError(`The system signature for ${correction.id} changed.`);
  needsCorrection||=original;
 }
 if(!needsCorrection)return atlas;

 return {...atlas,parts:atlas.parts.map(part=>{
  const correction=corrections.get(part.id);
  if(!correction||part.system===correction.system)return part;
  return {...part,sourceSystem:part.system,system:correction.system as SystemId};
 })};
}
