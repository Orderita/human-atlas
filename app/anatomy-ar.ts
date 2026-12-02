import type * as T from 'three';

export interface AnatomyARCapabilities {arSupported:boolean;requestAR:()=>Promise<void>}
export interface AnatomyARSnapshot {scene:T.Scene;place:(camera:T.Camera)=>void;dispose:()=>void}
interface Options {
  renderer:T.WebGLRenderer;camera:T.Camera;
  createSnapshot:()=>AnatomyARSnapshot;
  onActive:(active:boolean)=>void;
  onCapabilities?:(capabilities:AnatomyARCapabilities)=>void;
  message?:(kind:'unsupported'|'failed')=>string;
  // Explicit injection is used only by offline lifecycle fixtures.
  xr?:XRSystem|null;secureContext?:boolean;
}

/** Optional native WebXR only. Probing support never requests a session. */
export function createAnatomyAR(options:Options) {
  const {renderer,camera}=options;
  const xr=options.xr===undefined?(typeof navigator!=='undefined'?navigator.xr:null):options.xr;
  const secure=options.secureContext??(typeof isSecureContext!=='undefined'&&isSecureContext);
  let disposed=false,supported=false,pending=false,active=false;
  let session:XRSession|null=null,snapshot:AnatomyARSnapshot|null=null;
  let saved:{alpha:number;xrEnabled:boolean}|null=null,requestPromise:Promise<void>|null=null,cleanup:Promise<void>|null=null;
  const text=(kind:'unsupported'|'failed')=>options.message?.(kind)??(kind==='unsupported'
    ?'Native augmented reality is unavailable in this browser or context.'
    :'The AR session could not start. The regular viewer has been restored.');
  const publish=()=>options.onCapabilities?.({arSupported:!disposed&&supported,requestAR});
  const ended=()=>{void finish();};
  async function finish() {
    if(cleanup)return cleanup;
    if(!saved&&!snapshot&&!session&&!active&&!pending)return;
    cleanup=(async()=>{
      const accepted=session;session=null;accepted?.removeEventListener('end',ended);
      renderer.setAnimationLoop(null);
      try{await renderer.xr.setSession(null);}catch{/* Still restore local rendering after a failed XR attachment. */}
      try{snapshot?.dispose();}finally{
        snapshot=null;
        if(saved){renderer.setClearAlpha(saved.alpha);renderer.xr.enabled=saved.xrEnabled;saved=null;}
        active=false;pending=false;options.onActive(false);
        if(!disposed)publish();
      }
    })();
    try{await cleanup;}finally{cleanup=null;}
  }
  function requestAR():Promise<void> {
    if(disposed||!secure||!supported||!xr)return Promise.reject(new Error(text('unsupported')));
    if(requestPromise)return requestPromise;
    if(active)return Promise.resolve();
    pending=true;saved={alpha:renderer.getClearAlpha(),xrEnabled:renderer.xr.enabled};
    requestPromise=(async()=>{
      try{
        options.onActive(true);
        // Called immediately from the public button callback, before any await.
        const accepted=await xr.requestSession('immersive-ar',{requiredFeatures:['local-floor']});
        if(disposed){await accepted.end().catch(()=>{});await finish();return;}
        session=accepted;
        snapshot=options.createSnapshot();renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
        renderer.setClearAlpha(0);await renderer.xr.setSession(accepted);
        if(disposed||session!==accepted){await accepted.end().catch(()=>{});await finish();return;}
        // Three's own end listener must run first: it still uses its session
        // reference while restoring the framebuffer and drawing-buffer size.
        session.addEventListener('end',ended);
        pending=false;active=true;let placed=false;
        renderer.setAnimationLoop(()=>{
          if(disposed||!active||!snapshot)return;
          if(!placed){const xrCamera=renderer.xr.getCamera();xrCamera.updateMatrixWorld(true);snapshot.place(xrCamera);placed=true;}
          renderer.render(snapshot.scene,camera);
        });
      }catch{
        const accepted=session;if(accepted)await accepted.end().catch(()=>{});
        await finish();throw new Error(text('failed'));
      }
    })().finally(()=>{requestPromise=null;});
    return requestPromise;
  }
  publish();
  const ready=(async()=>{
    if(!secure||!xr)return;
    try{supported=await xr.isSessionSupported('immersive-ar');}catch{supported=false;}
    if(!disposed)publish();
  })();
  async function dispose(){if(disposed)return;disposed=true;supported=false;publish();const accepted=session;if(accepted){await accepted.end().catch(()=>{});if(requestPromise)await requestPromise.catch(()=>{});}await finish();}
  return {ready,requestAR,dispose};
}
