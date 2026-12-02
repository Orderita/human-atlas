import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {verifyStaticPayload} from '../scripts/verify-static-release.mjs';

function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ostazi-static-release-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const publicDir=path.join(root,'public'),distDir=path.join(root,'dist'),licenseFile=path.join(root,'LICENSE');
 const put=(base,relative,value)=>{const file=path.join(base,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);};
 const publicFiles={
  '404.html':'<!doctype html><title>Not found</title>',
  'LICENSE.txt':'MIT fixture license',
  'ATTRIBUTION.md':'Attribution',
  'PROVENANCE.md':'Provenance',
  'PROVENANCE.json':'{}',
  'HRA-PROVENANCE.json':'{}',
  'models/atlas.json':'{"chunks":[{"url":"/models/body-0.bin"}]}',
  'models/references.json':'[]',
  'models/body-0.bin':Buffer.from([0,1,2,3,4,5,6,7]),
  'models/body-0.bin.gz':Buffer.from([0x1f,0x8b,0,0]),
  'fonts/NotoSansArabic-VF.ttf':'fixture font',
  'fonts/NotoSansArabic-OFL.txt':'fixture OFL',
  '_headers':'/*\n  X-Content-Type-Options: nosniff',
  '_redirects':'/explorer.html /index.html 200',
 };
 for(const [relative,value] of Object.entries(publicFiles)){put(publicDir,relative,value);put(distDir,relative,value);}
 put(distDir,'index.html','<!doctype html><html lang="en" dir="ltr"><script src="/assets/index-Ab12.js"></script></html>');
 put(distDir,'assets/index-Ab12.js','export const fixture = true;');
 fs.writeFileSync(licenseFile,publicFiles['LICENSE.txt']);
 return {publicDir,distDir,licenseFile,put,publicFiles};
}

test('static verifier accepts the exact public payload and records actual file hashes',t=>{
 const options=fixture(t),manifest=verifyStaticPayload(options);
 assert.equal(manifest.files.length,Object.keys(options.publicFiles).length+2);
 const chunk=manifest.files.find(file=>file.path==='models/body-0.bin');
 assert.equal(chunk.bytes,8);
 assert.equal(chunk.sha256,crypto.createHash('sha256').update(options.publicFiles['models/body-0.bin']).digest('hex'));
 assert.equal(manifest.totalBytes,manifest.files.reduce((total,file)=>total+file.bytes,0));
 assert.equal(manifest.productionReady,false);
});

test('static verifier rejects a missing model chunk even when catalogue and notices exist',t=>{
 const options=fixture(t);fs.unlinkSync(path.join(options.distDir,'models/body-0.bin'));
 assert.throws(()=>verifyStaticPayload(options),/Missing public output models\/body-0\.bin/);
});

test('static verifier rejects same-length stale public bytes as well as stale gzip bytes',t=>{
 for(const relative of ['models/body-0.bin','models/body-0.bin.gz','PROVENANCE.json']){
  const options=fixture(t),bytes=Buffer.from(options.publicFiles[relative]);bytes[bytes.length-1]^=1;
  options.put(options.distDir,relative,bytes);
  assert.throws(()=>verifyStaticPayload(options),error=>error.message.includes('Stale or modified public output '+relative));
 }
});

test('static verifier rejects unexpected output files',t=>{
 const options=fixture(t);options.put(options.distDir,'unreviewed.bin','unexpected payload');
 assert.throws(()=>verifyStaticPayload(options),/Unexpected output unreviewed\.bin/);
});
