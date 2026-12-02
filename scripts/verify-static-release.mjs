import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.join(root,'dist');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function walk(dir,prefix='',visit){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){assert.ok(!entry.isSymbolicLink(),'No symlink may enter the payload');const relative=path.posix.join(prefix,entry.name),file=path.join(dir,entry.name);if(entry.isDirectory())walk(file,relative,visit);else visit(file,relative);}}
export function verifyStaticPayload({publicDir,distDir,licenseFile}){
 const publicFiles=new Map();
 walk(publicDir,'',(file,relative)=>{const b=fs.readFileSync(file);publicFiles.set(relative,{bytes:b.length,sha256:sha(b)});});
 const files=[],present=new Set();
 walk(distDir,'',(file,relative)=>{
  assert.ok(publicFiles.has(relative)||relative==='index.html'||/^assets\/[a-zA-Z0-9_-]+\.(?:js|css)$/.test(relative),'Unexpected output '+relative);
  assert.ok(!/(?:^|\/)(?:\.env[^/]*|\.git|node_modules|credentials|secrets)(?:\/|$)/i.test(relative));
  const b=fs.readFileSync(file);assert.ok(b.length<=25*1024*1024,'Pages per-file limit '+relative);
  const record={path:relative,bytes:b.length,sha256:sha(b)},source=publicFiles.get(relative);
  if(source)assert.ok(record.bytes===source.bytes&&record.sha256===source.sha256,'Stale or modified public output '+relative);
  present.add(relative);files.push(record);
 });
 for(const relative of publicFiles.keys())assert.ok(present.has(relative),'Missing public output '+relative);
 for(const required of ['index.html','404.html','LICENSE.txt','ATTRIBUTION.md','PROVENANCE.md','PROVENANCE.json','HRA-PROVENANCE.json','models/atlas.json','models/references.json','fonts/NotoSansArabic-VF.ttf','fonts/NotoSansArabic-OFL.txt','_headers','_redirects'])assert.ok(present.has(required),'Missing '+required);
 assert.equal(fs.readFileSync(path.join(distDir,'LICENSE.txt'),'utf8'),fs.readFileSync(licenseFile,'utf8'));
 assert.match(fs.readFileSync(path.join(distDir,'index.html'),'utf8'),/<html lang="en" dir="ltr">/);
 files.sort((a,b)=>a.path.localeCompare(b.path));
 return {schemaVersion:1,kind:'ostazi-human-atlas-static-preview',files,totalBytes:files.reduce((n,f)=>n+f.bytes,0),physicalPhoneVerified:false,productionReady:false};
}
if(process.argv[1]&&path.relative(path.resolve(process.argv[1]),fileURLToPath(import.meta.url))===''){
 const manifest=verifyStaticPayload({publicDir:path.join(root,'public'),distDir:dist,licenseFile:path.join(root,'LICENSE')});
 const json=JSON.stringify(manifest,null,2)+'\n',out=path.join(root,'outputs');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'release-manifest.json'),json);
 console.log(JSON.stringify({files:manifest.files.length,totalBytes:manifest.totalBytes,manifestSha256:sha(Buffer.from(json)),manifestPath:path.join(out,'release-manifest.json'),uploadRoot:dist,uploaded:false}));
}
