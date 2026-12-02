import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {resolveAnatomyName,normalizeArabicSearch,searchAnatomyConcepts,auditAnatomyLocalization,ANATOMY_SYSTEM_NAMES,getCoverageNoteAr,getDescriptionAr} from '../app/anatomy-localization.js';
import {UI_TRANSLATIONS,translateUi,viewerErrorText} from '../app/ui-localization.js';

const atlas=JSON.parse(fs.readFileSync(new URL('../public/models/atlas.json',import.meta.url),'utf8'));
const sourceName=name=>{const result=atlas.concepts.find(c=>c.name.toLowerCase()===name);assert.ok(result,name);return result;};

test('all actual BodyParts3D names have editorial Arabic while preserving source identities',()=>{
 assert.equal(atlas.parts.length,2234);assert.equal(atlas.concepts.length,3432);
 const original=JSON.stringify(atlas);
 for(const entry of [...atlas.parts,...atlas.concepts]){
  const result=resolveAnatomyName(entry);
  assert.match(result.primary,/[\u0621-\u064a]/,entry.name);
  assert.doesNotMatch(result.primary,/[A-Za-z\ufffd]/,entry.name);
  assert.equal(result.secondary,entry.name);
  assert.notEqual(result.status,'untranslated',entry.name);
  assert.equal(result.clinicallyReviewed,false);
  assert.deepEqual(result.unresolvedTerms,[],entry.name);
 }
 assert.equal(JSON.stringify(atlas),original);
 const coverage=auditAnatomyLocalization(atlas.concepts);
 assert.equal(coverage.total,3432);assert.equal(coverage.untranslated,0);assert.equal(coverage.clinicallyReviewed,0);
 assert.ok(coverage.composed>coverage.curated);
 assert.equal(Object.keys(ANATOMY_SYSTEM_NAMES).length,15);
 assert.deepEqual(Object.keys(ANATOMY_SYSTEM_NAMES).sort(),[...new Set(atlas.parts.map(p=>p.system))].sort());
});

test('normalization folds Arabic spelling, diacritics, scripts and digits for search only',()=>{
 assert.equal(normalizeArabicSearch('أَ إِ آ ٱ'),'ا ا ا ا');
 assert.equal(normalizeArabicSearch('كُلْيَة كليه كلیة'),'كليه كليه كليه');
 assert.equal(normalizeArabicSearch('ي ى ئ ی'),'ي ي ي ي');
 assert.equal(normalizeArabicSearch('رِئَة رئه'),'ريه ريه');
 assert.equal(normalizeArabicSearch('كَـبِد\u200f'),'كبد');
 assert.equal(normalizeArabicSearch('FMA-۱۲٣ / ١٢٣'),'fma 123 123');
 assert.equal(resolveAnatomyName('LEFT kidney').secondary,'LEFT kidney');
});

test('each imported HRA part has an editorial Arabic name and retains its exact independent-source label',()=>{
 const catalogue=JSON.parse(fs.readFileSync(new URL('../public/models/references.json',import.meta.url),'utf8'));
 const references=Array.isArray(catalogue)?catalogue:catalogue.references;
 let count=0;
 assert.equal(references.length,9);
 const hra=references.filter(reference=>reference.atlasUrl.startsWith('/models/hra-'));
 assert.equal(hra.length,8);
 for(const reference of hra){
  const document=JSON.parse(fs.readFileSync(new URL('../public'+reference.atlasUrl,import.meta.url),'utf8'));
  const before=JSON.stringify(document);
  for(const part of document.parts){
   const result=resolveAnatomyName(part);
   assert.notEqual(part.name,'-',part.id);
   assert.equal(result.secondary,part.name);
   assert.notEqual(result.status,'untranslated',part.name);
   assert.equal(result.clinicallyReviewed,false);
   assert.match(result.primary,/[\u0621-\u064a]/,part.name);
   assert.doesNotMatch(result.primary,/VH_|Allen_/i,part.name);
   count++;
  }
  assert.equal(JSON.stringify(document),before);
 }
 assert.equal(count,447);
});

test('Arabic, original names and FMA searches return the same real concept with exact names ranked first',()=>{
 const kidney=sourceName('left kidney');
 for(const query of ['الكلية اليسرى','كُلْيَه يسرى','left kidney',kidney.id]){
  assert.equal(searchAnatomyConcepts(atlas.concepts,query)[0].id,kidney.id,query);
 }
 assert.equal(searchAnatomyConcepts(atlas.concepts,'القلب')[0].id,sourceName('heart').id);
 assert.equal(searchAnatomyConcepts(atlas.concepts,'right lung')[0].id,sourceName('right lung').id);
 assert.ok(searchAnatomyConcepts(atlas.concepts,'رئه يمنى').some(c=>c.id===sourceName('right lung').id));
 assert.equal(searchAnatomyConcepts(atlas.concepts,'not-a-real-structure-xyz').length,0);
 assert.ok(searchAnatomyConcepts(atlas.concepts,'').some(c=>c.id===sourceName('left lung').id));
 const independent=[{id:'UBERON:0000970',name:'Left eye',elements:['source-eye']}];
 assert.deepEqual(searchAnatomyConcepts(independent,''),independent,'an independent reference still lists structures without a preferred whole-body name');
});

test('family search excludes adrenal, brain ventricle and gallbladder false friends',()=>{
 const renal=searchAnatomyConcepts(atlas.concepts,'كلية',3432);
 assert.ok(renal.some(c=>c.name==='left renal artery'));
 assert.ok(renal.every(c=>!/adrenal|suprarenal/i.test(c.name)));
 const cardiac=searchAnatomyConcepts(atlas.concepts,'قلب',3432);
 for(const name of ['third ventricle','fourth ventricle','left lateral ventricle','interventricular foramen']) assert.ok(cardiac.every(c=>c.name!==name),name);
 assert.ok(searchAnatomyConcepts(atlas.concepts,'مثانة',3432).every(c=>c.name!=='gallbladder'));
});

test('laterality, source parts, bronchus terminology and unknown fallback remain explicit',()=>{
 assert.equal(resolveAnatomyName('left kidney').primary,'الكلية اليسرى');
 assert.equal(resolveAnatomyName('right femur').primary,'عظم الفخذ الأيمن');
 assert.equal(resolveAnatomyName('left main bronchus').primary,'الشعبة الهوائية الرئيسية اليسرى');
 assert.equal(resolveAnatomyName('trachea').primary,'الرغامى');
 assert.match(resolveAnatomyName('component of intervertebral disk').primary,/^جزء من /);
 const result=resolveAnatomyName('unknown unreviewed structure xyz');
 assert.equal(result.status,'untranslated');assert.match(result.primary,/تحتاج إلى تعريب/);assert.equal(result.secondary,'unknown unreviewed structure xyz');
 assert.match(getCoverageNoteAr(sourceName('left lung')),/الشعب والأوعية/);
 assert.doesNotMatch(getCoverageNoteAr(sourceName('left lung'),'hra-lungs'),/الشعب والأوعية/);
 assert.match(getDescriptionAr('heart','cardiac'),/مضخة عضلية/);
 for(const label of ['constructor','toString','__proto__']){
  assert.equal(resolveAnatomyName(label).status,'untranslated');
  assert.equal(translateUi(label),label);
  assert.equal(typeof getDescriptionAr(label,'unknown'),'string');
 }
});

test('all literal UI dictionary calls are translated and English is the default',()=>{
 const src=fs.readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8');
 const ast=ts.createSourceFile('page.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),keys=[];
 function walk(node){
  if(ts.isCallExpression(node)&&node.expression.getText(ast)==='t'&&ts.isStringLiteral(node.arguments[0]))keys.push(node.arguments[0].text);
  if(ts.isStringLiteral(node)&&/[\u0621-\u064a]/.test(node.text)&&node.text!=='العربية')assert.ok(Object.hasOwn(UI_TRANSLATIONS,node.text),`unmapped UI data label: ${node.text}`);
  if(ts.isJsxText(node))assert.doesNotMatch(node.text,/[\u0621-\u064a]/,'raw Arabic JSX bypasses the locale dictionary');
  ts.forEachChild(node,walk);
 }
 walk(ast);assert.ok(keys.length>100);
 for(const key of keys){assert.ok(Object.hasOwn(UI_TRANSLATIONS,key),key);assert.doesNotMatch(translateUi(key),/[\u0621-\u064a]/,key);assert.equal(translateUi(key,'ar'),key);}
 assert.equal(translateUi('ابحث عن بنية'),'Find a structure');
 assert.equal(translateUi('Find a structure','ar'),'ابحث عن بنية');
 assert.match(viewerErrorText('An anatomy file was incomplete.','ar'),/لم يكتمل/);
 assert.doesNotMatch(viewerErrorText('تعذر تحميل فهرس التشريح.','en'),/[\u0621-\u064a]/);
});
