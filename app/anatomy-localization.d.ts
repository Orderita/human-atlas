import type {Concept, SystemId} from './anatomy';
export type AnatomyNameInput = string | {name?:string;englishName?:string;conceptName?:string;sourceName?:string;sourceId?:string;sourceNode?:string;id?:string;system?:string;systemId?:string};
export interface AnatomyName {nameAr:string;primary:string;secondary:string;status:'curated'|'composed'|'untranslated';clinicallyReviewed:false;origin?:'hra-editorial';unresolvedTerms:readonly string[]}
export interface LocalizationAudit {total:number;curated:number;composed:number;untranslated:number;clinicallyReviewed:0;unknownTerms:{term:string;count:number}[];noteAr:string}
export const ANATOMY_SYSTEM_NAMES:Readonly<Record<SystemId,string>>;
export function getAnatomySystemName(id:string|{id:string}):string;
export const getSystemNameAr:typeof getAnatomySystemName;
export function resolveAnatomyName(input:AnatomyNameInput):AnatomyName;
export function normalizeAnatomySearch(value:unknown):string;
export const normalizeArabicSearch:typeof normalizeAnatomySearch;
export function buildAnatomySearchText(input:AnatomyNameInput,systemId?:string):string;
export function matchesAnatomySearch(input:AnatomyNameInput,query:string,systemId?:string):boolean;
export function auditAnatomyLocalization(entries:Iterable<AnatomyNameInput>):LocalizationAudit;
export function searchAnatomyConcepts(concepts:Concept[],query:string,limit?:number):Concept[];
export function getDescriptionAr(name:string,system:SystemId):string;
export function hasOrganDescription(name:string):boolean;
export function getCoverageNoteAr(concept:Concept|null,referenceId?:string):string;
export function localizeViewerError(message:string):string;
