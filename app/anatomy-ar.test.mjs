import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';

const source=stripTypeScriptTypes(fs.readFileSync(new URL('./anatomy-ar.ts',import.meta.url),'utf8'),{mode:'strip'});
const {createAnatomyAR}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const turn=()=>new Promise(resolve=>setImmediate(resolve));
async function flush(){await turn();await turn();}
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
class Session {
  constructor(){this.listeners=new Set();this.endCalls=0;}
  addEventListener(name,callback){if(name==='end')this.listeners.add(callback);}
  removeEventListener(name,callback){if(name==='end')this.listeners.delete(callback);}
  async end(){this.endCalls++;this.emitEnd();}
  emitEnd(){for(const callback of [...this.listeners])callback();}
}
function fixture({supported=true,secure=true,rejectRequest=false,rejectAttachment=false,pendingRequest=null}={}){
  const calls=[],capabilities=[],active=[],session=new Session();let alpha=1,loop=null,disposed=0,placed=0,rendered=0,managerSession=null;
  const renderer={xr:{enabled:false,isPresenting:false,async setSession(value){calls.push(['attach',value]);managerSession=value;if(value&&rejectAttachment)throw Error('OFFLINE_ATTACH_REJECTED');
    if(value)value.addEventListener('end',()=>{assert.notEqual(managerSession,null,'Three must restore its own session before the adapter clears it');managerSession=null;});},setReferenceSpaceType(value){calls.push(['reference',value]);},getCamera(){return {kind:'offline-camera',updateMatrixWorld(){}};}},
    getClearAlpha:()=>alpha,setClearAlpha(value){alpha=value;},setAnimationLoop(value){loop=value;},render(){rendered++;}};
  const xr={async isSessionSupported(mode){calls.push(['probe',mode]);return supported;},requestSession(mode,options){calls.push(['request',mode,options]);if(rejectRequest)return Promise.reject(Error('OFFLINE_PERMISSION_REJECTED'));return pendingRequest?.promise??Promise.resolve(session);}};
  const ar=createAnatomyAR({renderer,camera:{},xr,secureContext:secure,onCapabilities:value=>capabilities.push(value),onActive:value=>active.push(value),
    createSnapshot(){calls.push(['snapshot']);return {scene:{kind:'offline-frozen-scene'},place(){placed++;},dispose(){disposed++;}};}});
  return {ar,calls,capabilities,active,session,renderer,alpha:()=>alpha,loop:()=>loop,disposed:()=>disposed,placed:()=>placed,rendered:()=>rendered};
}

test('AR only probes support on load and never requests a session without the explicit method',async()=>{
  const app=fixture();await app.ar.ready;
  assert.deepEqual(app.calls,[['probe','immersive-ar']]);
  assert.equal(app.capabilities.at(-1).arSupported,true);assert.equal(app.active.length,0);assert.equal(app.loop(),null);
  await app.ar.dispose();
});

test('AR stays unsupported on insecure contexts and unsupported hardware without requesting access',async()=>{
  for(const options of [{secure:false},{supported:false}]){
    const app=fixture(options);await app.ar.ready;
    assert.equal(app.capabilities.at(-1).arSupported,false);
    await assert.rejects(app.ar.requestAR(),/unavailable/);
    assert.equal(app.calls.some(call=>call[0]==='request'),false);assert.equal(app.active.length,0);
    await app.ar.dispose();
  }
});

test('explicit AR starts one native floor-based session and renders a frozen transparent snapshot',async()=>{
  const app=fixture();await app.ar.ready;
  const first=app.ar.requestAR(),second=app.ar.requestAR();assert.equal(first,second);await first;
  assert.equal(app.calls.filter(call=>call[0]==='request').length,1);
  assert.deepEqual(app.calls.find(call=>call[0]==='request').slice(1),['immersive-ar',{requiredFeatures:['local-floor']}]);
  assert.equal(app.alpha(),0);assert.equal(app.renderer.xr.enabled,true);assert.deepEqual(app.active,[true]);
  app.loop()(0,{});app.loop()(16,{});assert.equal(app.placed(),1);assert.equal(app.rendered(),2);
  await app.ar.dispose();assert.equal(app.session.endCalls,1);assert.equal(app.disposed(),1);
  assert.equal(app.alpha(),1);assert.equal(app.renderer.xr.enabled,false);assert.equal(app.loop(),null);assert.deepEqual(app.active,[true,false]);
});

test('native session end restores the regular loop and disposes the snapshot exactly once',async()=>{
  const app=fixture();await app.ar.ready;await app.ar.requestAR();
  app.session.emitEnd();await flush();
  assert.equal(app.loop(),null);assert.equal(app.disposed(),1);assert.equal(app.alpha(),1);assert.equal(app.renderer.xr.enabled,false);
  assert.deepEqual(app.active,[true,false]);
  await app.ar.dispose();assert.equal(app.disposed(),1);
});

test('session permission rejection restores state without creating or rendering a snapshot',async()=>{
  const app=fixture({rejectRequest:true});await app.ar.ready;
  await assert.rejects(app.ar.requestAR(),/could not start/);
  assert.equal(app.calls.some(call=>call[0]==='snapshot'),false);assert.deepEqual(app.active,[true,false]);
  assert.equal(app.alpha(),1);assert.equal(app.renderer.xr.enabled,false);assert.equal(app.loop(),null);
  await app.ar.dispose();
});

test('a failed XR renderer attachment ends the accepted session and restores state',async()=>{
  const app=fixture({rejectAttachment:true});await app.ar.ready;
  await assert.rejects(app.ar.requestAR(),/could not start/);await flush();
  assert.equal(app.session.endCalls,1);assert.equal(app.disposed(),1);assert.equal(app.alpha(),1);assert.equal(app.loop(),null);
  assert.deepEqual(app.active,[true,false]);await app.ar.dispose();
});

test('disposing during a pending permission request ends any later session without attaching it',async()=>{
  const pending=deferred(),app=fixture({pendingRequest:pending});await app.ar.ready;
  const request=app.ar.requestAR();await app.ar.dispose();
  pending.resolve(app.session);await request;
  assert.equal(app.session.endCalls,1);assert.equal(app.calls.some(call=>call[0]==='snapshot'),false);
  assert.equal(app.calls.some(call=>call[0]==='attach'&&call[1]===app.session),false);
  assert.equal(app.alpha(),1);assert.equal(app.loop(),null);assert.equal(app.capabilities.at(-1).arSupported,false);
  assert.deepEqual(app.active,[true,false]);
});
