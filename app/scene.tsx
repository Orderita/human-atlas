import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createExplosionLayout,type LayoutCell} from './explosion-layout';
import {decodeModelResponse} from './model-download';
import {PointerTap} from './pointer-tap';
import {SYSTEMS,type Atlas,type SceneState} from './anatomy';
import {resolveAnatomyName} from './anatomy-localization';
import {getPartMotion} from './anatomy-motion';
import {createAnatomyAR,type AnatomyARCapabilities,type AnatomyARSnapshot} from './anatomy-ar';
import {boundsInViewerSection,composePartTransform,frameViewerBounds,isSinglePartHighlighted,naturalPartColor,partExplosionOffset,pointInViewerSection,shouldAutoRotate,unionViewerBounds,viewerSection,visibleViewerParts,type Vector3Tuple,type ViewerBounds,type ViewerInsets,type ViewerSection} from './viewer-geometry';

interface Props {atlas:Atlas;state:SceneState;locale?:'en'|'ar';language?:'en'|'ar';onCapabilities?:(capabilities:AnatomyARCapabilities)=>void;onSelect:(id:string)=>void;onProgress:(n:number)=>void;onError:(s:string)=>void}
type CameraFrame = ReturnType<typeof frameViewerBounds>;
type CameraTween = {started:number;fromPosition:T.Vector3;fromTarget:T.Vector3;to:CameraFrame};
type Target = {index:number;x:number;y:number;left:number;right:number;top:number;bottom:number};

export default function AnatomyScene({atlas,state,locale,language,onCapabilities,onSelect,onProgress,onError}:Props) {
 const host=useRef<HTMLDivElement>(null),latest=useRef(state),select=useRef(onSelect),wake=useRef<()=>void>(()=>{});
 const localeRef=useRef(locale??language??'en');localeRef.current=locale??language??'en';
 const capabilitiesRef=useRef(onCapabilities);capabilitiesRef.current=onCapabilities;
 latest.current=state;select.current=onSelect;
 useEffect(()=>{wake.current();},[state,locale,language]);
 useEffect(()=>{
  const el=host.current!;
  let disposed=false,frame=0,dirty=true,ready=false,contextUnavailable=false,arActive=false,amount=0;
  let arCapabilities:AnatomyARCapabilities|null=null;
  const publishARCapabilities=()=>{if(arCapabilities)capabilitiesRef.current?.({...arCapabilities,arSupported:arCapabilities.arSupported&&ready&&!contextUnavailable&&!disposed});};
  let lastState:SceneState|null=null,lastView='',lastReset=-1,lastFocus=-1,lastIsolate=false,lastFocusKey='',layoutKey='',lastExtent=-1;
  let focusActive=false,lastExplode=-1,viewportVersion=0,tween:CameraTween|null=null;
  let visibleParts=visibleViewerParts(atlas.parts,latest.current),currentBounds:ViewerBounds|null=null,currentSection:ViewerSection|null=null;
  let cells=new Map<string,LayoutCell>(),targets:Target[]=[];
  const abort=new AbortController(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const message=(english:string,arabic:string)=>localeRef.current==='ar'?arabic:english;
  let renderer:T.WebGLRenderer;
  try {renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}
  catch {onError(message('This browser could not start the 3D viewer. Please try a browser with WebGL enabled.','تعذّر بدء العرض ثلاثي الأبعاد. جرّب متصفحًا محدّثًا مع تفعيل تسريع الرسوم.'));return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<768?1.5:2));
  renderer.setClearColor('#f2f3f3',1);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.localClippingEnabled=true;
  el.appendChild(renderer.domElement);renderer.domElement.setAttribute('role','img');let lastLocale='';
  function updateAccessibleLabel(){if(lastLocale===localeRef.current)return;lastLocale=localeRef.current;renderer.domElement.setAttribute('aria-label',message('Interactive human anatomy. Drag to orbit, pinch or scroll to zoom, and tap a structure to inspect it.','أطلس تشريح تفاعلي. اسحب للدوران، ومرّر أو باعد إصبعيك للتقريب، واضغط على بنية لتحديدها.'));}
  updateAccessibleLabel();
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.005,100),controls=new OrbitControls(camera,renderer.domElement);
  camera.position.set(1.4,1.05,3.6);controls.target.set(0,.85,0);controls.enableDamping=true;controls.dampingFactor=.085;
  controls.zoomSpeed=.35;controls.rotateSpeed=.7;controls.panSpeed=.6;controls.minDistance=.07;controls.maxDistance=40;controls.maxPolarAngle=Math.PI*.96;
  function schedule(){if(!disposed&&!contextUnavailable&&!arActive&&!document.hidden&&!frame)frame=requestAnimationFrame(animate);}
  wake.current=schedule;
  controls.addEventListener('change',()=>{dirty=true;schedule();});
  controls.addEventListener('start',()=>{tween=null;});
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);
  scene.environment=env.texture;room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xffffff,0xa7acb2,1.05));
  const key=new T.DirectionalLight(0xfffaf4,2.3);key.position.set(-2,4,3);scene.add(key);
  const rim=new T.DirectionalLight(0xe9f0ff,1.8);rim.position.set(2,2,-3);scene.add(rim);
  const ground=new T.Mesh(new T.CircleGeometry(30,96),new T.MeshStandardMaterial({color:0xd5d9dc,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.019;scene.add(ground);
  const platform=new T.Mesh(new T.CylinderGeometry(.68,.7,.028,100),new T.MeshStandardMaterial({color:0xeeeeec,metalness:.05,roughness:.78}));platform.position.y=-.016;scene.add(platform);
  const ring=new T.Mesh(new T.RingGeometry(.63,.632,128),new T.MeshBasicMaterial({color:0x8c969f,transparent:true,opacity:.4,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.001;scene.add(ring);
  const innerRing=new T.Mesh(new T.RingGeometry(.55,.551,128),new T.MeshBasicMaterial({color:0xa4aeb8,transparent:true,opacity:.16,side:T.DoubleSide}));innerRing.rotation.x=-Math.PI/2;innerRing.position.y=.001;scene.add(innerRing);

  const width=T.MathUtils.ceilPowerOfTwo(atlas.parts.length),data=new Float32Array(width*4),partTexture=new T.DataTexture(data,width,1,T.RGBAFormat,T.FloatType);
  const selectedData=new Uint8Array(width*4),selectionTexture=new T.DataTexture(selectedData,width,1);
  const motionData=new Float32Array(width*4),motionTexture=new T.DataTexture(motionData,width,1,T.RGBAFormat,T.FloatType);
  atlas.parts.forEach((_,index)=>{motionData[index*4]=1;});
  partTexture.needsUpdate=selectionTexture.needsUpdate=motionTexture.needsUpdate=true;
  const materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],pickers:(T.Mesh|undefined)[]=[];
  const renderBatches:{mesh:T.Mesh;partIndices:number[]}[]=[];
  const bounds=atlas.parts.map(part=>new T.Box3(new T.Vector3().fromArray(part.bounds[0]),new T.Vector3().fromArray(part.bounds[1])));
  const centers=bounds.map(box=>box.getCenter(new T.Vector3()));
  const offsets=atlas.parts.map(()=>[0,0,0] as Vector3Tuple),scales=atlas.parts.map(()=>1);
  const offsetById=new Map(atlas.parts.map((part,index)=>[part.id,offsets[index]])),scaleById=new Map(atlas.parts.map(part=>[part.id,1]));
  const systemIndex=new Map(SYSTEMS.map((system,index)=>[system.id,index]));
  const partColors=atlas.parts.map(part=>new T.Color(naturalPartColor(part)));
  const clipPlane=new T.Plane(),clipPlanes=[clipPlane];let clippingEnabled=false,lastSectionKey='';
  const markerPositions=new Float32Array(atlas.parts.length*3),markerGeometry=new T.BufferGeometry();markerGeometry.setAttribute('position',new T.BufferAttribute(markerPositions,3));
  const markerMaterial=new T.PointsMaterial({color:0x64748b,size:5,sizeAttenuation:false,transparent:true,opacity:.72,depthTest:false});
  markerMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;');};
  const markers=new T.Points(markerGeometry,markerMaterial);markers.frustumCulled=false;markers.renderOrder=10;markers.visible=false;scene.add(markers);
  const hover=document.createElement('div');hover.className='part-hover';hover.setAttribute('role','tooltip');hover.hidden=true;el.appendChild(hover);
  const hoverPrimary=document.createElement('strong'),hoverSecondary=document.createElement('small');hoverPrimary.style.display='block';hoverSecondary.style.display='block';hoverSecondary.style.fontSize='.8em';hoverSecondary.dir='ltr';hoverSecondary.lang='en';hover.appendChild(hoverPrimary);hover.appendChild(hoverSecondary);
  let hoverIndex=-1,hoverLocale='';
  function updateHover(index:number){if(index<0||hoverIndex===index&&hoverLocale===localeRef.current)return;hoverIndex=index;hoverLocale=localeRef.current;hover.dir=localeRef.current==='ar'?'rtl':'ltr';
   const part=atlas.parts[index],name=resolveAnatomyName(part);hoverPrimary.textContent=localeRef.current==='ar'?name.primary:part.name;hoverSecondary.textContent=name.secondary||part.name;hoverSecondary.hidden=localeRef.current!=='ar'||!name.secondary;}
  const projected=new T.Vector3(),pickerMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});materials.push(pickerMaterial);
  function materialFor(system:string) {
   const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:0,roughness:system==='skeletal'?.8:.73,side:T.DoubleSide,
    transparent:system==='integumentary',opacity:system==='integumentary'?.1:1,depthWrite:system!=='integumentary'});
   material.onBeforeCompile=shader=>{
    shader.uniforms.partState={value:partTexture};shader.uniforms.selectionState={value:selectionTexture};shader.uniforms.motionState={value:motionTexture};shader.uniforms.stateWidth={value:width};
    shader.vertexShader='attribute float partIndex; uniform sampler2D partState; uniform sampler2D selectionState; uniform sampler2D motionState; uniform float stateWidth; varying float partVisible; varying float partSelected; varying float partSignal;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); vec4 motion = texture2D(motionState, stateUv); transformed = transformed * motion.r + state.xyz; partVisible = state.w; partSelected = texture2D(selectionState, stateUv).r; partSignal = motion.g;');
    shader.fragmentShader='varying float partVisible; varying float partSelected; varying float partSignal;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (partVisible < 0.5) discard;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.70, 0.36), partSignal * 0.32); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.85, 0.78), partSelected * 0.75);');
   };
   materials.push(material);return material;
  }
  const mats=new Map(SYSTEMS.map(system=>[system.id,materialFor(system.id)]));
  function updateSection() {
   currentSection=viewerSection(currentBounds,latest.current.section);
   if(currentSection)clipPlane.set(new T.Vector3().fromArray(currentSection.normal),currentSection.constant);
   const enabled=Boolean(currentSection);
   if(enabled!==clippingEnabled){materials.forEach(material=>{material.clippingPlanes=enabled?clipPlanes:null;material.needsUpdate=true;});markerMaterial.clippingPlanes=enabled?clipPlanes:null;markerMaterial.needsUpdate=true;clippingEnabled=enabled;}
  }
  let loaded=0;
  async function loadChunk(index:number) {
   const chunk=atlas.chunks[index],compressed=!!chunk.gzip&&typeof DecompressionStream!=='undefined';
   const response=await fetch(compressed?chunk.gzip!:chunk.url,{signal:abort.signal});
   const buffer=await decodeModelResponse(response,chunk.bytes,compressed);if(disposed)return;
   const groups=new Map<string,T.BufferGeometry[]>();
   atlas.parts.forEach((part,partIndex)=>{
    if(part.chunk!==index)return;
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,part.positions,part.vertexCount*3),3));
    geometry.setAttribute('normal',new T.BufferAttribute(new Int16Array(buffer,part.normals,part.vertexCount*3),3,true));
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(buffer,part.indices,part.indexCount),1));geometry.boundingBox=bounds[partIndex].clone();geometry.computeBoundingSphere();
    const pick=new T.Mesh(geometry,pickerMaterial);pick.matrixAutoUpdate=false;pickers[partIndex]=pick;geometries.push(geometry);
    geometry.setAttribute('partIndex',new T.BufferAttribute(new Float32Array(part.vertexCount).fill(partIndex),1));
    const color=partColors[partIndex],colors=new Uint8Array(part.vertexCount*3),r=Math.round(color.r*255),g=Math.round(color.g*255),b=Math.round(color.b*255);
    for(let vertex=0;vertex<part.vertexCount;vertex++){colors[vertex*3]=r;colors[vertex*3+1]=g;colors[vertex*3+2]=b;}
    geometry.setAttribute('color',new T.BufferAttribute(colors,3,true));
    const list=groups.get(part.system)??[];list.push(geometry);groups.set(part.system,list);
   });
   groups.forEach((source,system)=>{const geometry=mergeGeometries(source,false);if(!geometry)throw new Error('تعذّر تجميع نماذج التشريح.');geometries.push(geometry);
    const mesh=new T.Mesh(geometry,mats.get(system as never));mesh.frustumCulled=false;renderBatches.push({mesh,partIndices:source.map(part=>part.attributes.partIndex.getX(0))});scene.add(mesh);});
   lastState=null;loaded++;onProgress(Math.round(loaded/atlas.chunks.length*100));dirty=true;schedule();
  }
  (async()=>{try{let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<atlas.chunks.length){const index=cursor++;await loadChunk(index);}}));if(!disposed){ready=true;dirty=true;publishARCapabilities();schedule();}}
   catch{if(!disposed)onError(message('Could not load the anatomy. Check your connection and reload the viewer.','تعذّر تحميل نماذج التشريح. تحقّق من الاتصال ثم أعد تحميل العارض.'));}})();

  function insets():ViewerInsets {
   const rect=el.getBoundingClientRect(),w=el.clientWidth,h=el.clientHeight,mobile=w<768&&h>=w;
   const result={top:mobile?110:h<600?12:100,right:20,bottom:mobile?160:130,left:20};
   function obstacle(selector:string,kind:'top'|'side'|'bottom') {
    const node=document.querySelector<HTMLElement>(selector);if(!node)return;
    const style=window.getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden')return;
    const box=node.getBoundingClientRect();if(box.width<1||box.height<1)return;
    if(kind==='top')result.top=Math.max(result.top,box.bottom-rect.top+16);
    else if(kind==='bottom')result.bottom=Math.max(result.bottom,rect.bottom-box.top+16);
    else if(box.left+box.width/2<rect.left+w/2)result.left=Math.max(result.left,box.right-rect.left+20);
    else result.right=Math.max(result.right,rect.right-box.left+20);
   }
   obstacle('.identity','top');obstacle('.view-controls','top');obstacle('.bottom-dock','bottom');obstacle('.body-presets','bottom');
   for(const selector of ['.layers-panel','.reference-controls','.simulation-controls','.section-controls']){
    if(mobile){if(selector!=='.layers-panel')obstacle(selector,'bottom');}
    else obstacle(selector,'side');
   }
   if(latest.current.inspectorOpen){const sheet=document.querySelector('.detail-sheet')?.getBoundingClientRect();if(sheet)obstacle('.detail-sheet',sheet.width>w*.68?'bottom':'side');}
   return result;
  }
  function applyLimits(value:CameraFrame) {controls.minDistance=value.minDistance;controls.maxDistance=value.maxDistance;camera.near=value.near;camera.far=value.far;camera.updateProjectionMatrix();}
  function frameBounds(box:ViewerBounds,direction:readonly number[],inventory=false,smooth=false) {
   const next=frameViewerBounds(box,{width:el.clientWidth,height:el.clientHeight,insets:insets()},direction,inventory);
   camera.setViewOffset(el.clientWidth,el.clientHeight,next.viewOffset.x,next.viewOffset.y,el.clientWidth,el.clientHeight);camera.updateProjectionMatrix();
   if(smooth&&!reduced.matches){controls.minDistance=Math.min(controls.minDistance,next.minDistance);controls.maxDistance=Math.max(controls.maxDistance,next.maxDistance);camera.near=Math.min(camera.near,next.near);camera.far=Math.max(camera.far,next.far);camera.updateProjectionMatrix();
    tween={started:performance.now(),fromPosition:camera.position.clone(),fromTarget:controls.target.clone(),to:next};}
   else {tween=null;applyLimits(next);camera.position.fromArray(next.position);controls.target.fromArray(next.target);controls.update();}
   dirty=true;schedule();
  }
  function fit(view:string,smooth=false) {
   const box=currentBounds||unionViewerBounds(atlas.parts);if(!box)return;
   if(amount>.8)view='front';
   const direction=view==='front'?[0,.02,1]:view==='back'?[0,.02,-1]:view==='side'?[1,.02,0]:[.35,.06,1];
   frameBounds(box,direction,amount>.75,smooth);
  }
  function focusSelected(smooth=false) {
   const selected=new Set(latest.current.selected),parts=visibleParts.filter(part=>selected.has(part.id));
   const box=unionViewerBounds(parts,offsetById,scaleById);if(!box)return;
   frameBounds(box,[.2,.1,1],false,smooth);
  }
  function resize() {if(el.clientWidth<1||el.clientHeight<1)return;viewportVersion++;layoutKey='';lastState=null;
   renderer.setPixelRatio(Math.min(devicePixelRatio,el.clientWidth<768||el.clientHeight<600?1.5:2));camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);
   if(focusActive||latest.current.isolate)focusSelected();else fit(latest.current.view);schedule();}
  const observer=new ResizeObserver(resize);observer.observe(el);
  // Native disclosure panels can resize without changing the canvas itself.
  // Reframe around their actual visible bounds instead of covering the organ.
  for(const node of document.querySelectorAll('.identity,.view-controls,.reference-controls,.simulation-controls,.section-controls,.body-presets,.bottom-dock'))observer.observe(node);
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),tap=new PointerTap(),worldBox=new T.Box3(),hitPoint=new T.Vector3();
  function findTarget(x:number,y:number,radius:number) {let best=-1,score=Infinity;for(const target of targets){const dx=Math.max(target.left-x,0,x-target.right),dy=Math.max(target.top-y,0,y-target.bottom),distance=Math.hypot(dx,dy);if(distance>radius)continue;const candidate=distance+Math.hypot(target.x-x,target.y-y)*.025;if(candidate<score){score=candidate;best=target.index;}}return best;}
  const down=(event:PointerEvent)=>{hover.hidden=true;tap.down(event.pointerId,event.clientX,event.clientY,event.pointerType==='touch'?12:5);};
  const move=(event:PointerEvent)=>{tap.move(event.pointerId,event.clientX,event.clientY);if(event.buttons||amount<.5||event.pointerType==='touch'){hover.hidden=true;return;}
   const rect=el.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,index=findTarget(x,y,12);hover.hidden=index<0;renderer.domElement.style.cursor=index<0?'grab':'pointer';
   if(index>=0){updateHover(index);hover.style.left=`${Math.max(8,Math.min(x+14,el.clientWidth-260))}px`;hover.style.top=`${Math.max(8,Math.min(y+18,el.clientHeight-55))}px`;}};
  const cancel=(event:PointerEvent)=>tap.cancel(event.pointerId);
  const up=(event:PointerEvent)=>{const validTap=tap.up(event.pointerId,event.clientX,event.clientY);if(!validTap||!ready||contextUnavailable)return;
   const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
   let nearest=Infinity,found=-1;const hasSolid=atlas.parts.some((part,index)=>part.system!=='integumentary'&&data[index*4+3]>.5);
   pickers.forEach((mesh,index)=>{if(!mesh||data[index*4+3]<.5||(hasSolid&&atlas.parts[index].system==='integumentary'))return;
    worldBox.copy(bounds[index]).applyMatrix4(mesh.matrixWorld);if(!raycaster.ray.intersectBox(worldBox,hitPoint))return;
    const hit=raycaster.intersectObject(mesh,false).find(candidate=>pointInViewerSection([candidate.point.x,candidate.point.y,candidate.point.z],currentSection));
    if(hit&&hit.distance<nearest){nearest=hit.distance;found=index;}});
   // Approximate inventory hit targets must never bypass a visual clipping plane.
   if(found<0&&amount>.45&&!currentSection)found=findTarget(event.clientX-rect.left,event.clientY-rect.top,event.pointerType==='touch'?24:16);
   if(found>=0){hover.hidden=true;select.current(atlas.parts[found].id);}
  };
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',cancel);
  const clock=new T.Clock();let elapsed=0;
  function projectTargets() {
   targets=[];if(amount<=.45)return;
   const hasSolid=atlas.parts.some((part,index)=>part.system!=='integumentary'&&data[index*4+3]>.5);
   atlas.parts.forEach((part,index)=>{if(data[index*4+3]<.5||(hasSolid&&part.system==='integumentary'))return;
    const offset=offsets[index],scale=scales[index],box={min:part.bounds[0].map((value,axis)=>value*scale+offset[axis]) as Vector3Tuple,max:part.bounds[1].map((value,axis)=>value*scale+offset[axis]) as Vector3Tuple};
    if(!boundsInViewerSection(box,currentSection))return;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(let corner=0;corner<8;corner++){projected.set(box[corner&1?'max':'min'][0],box[corner&2?'max':'min'][1],box[corner&4?'max':'min'][2]).project(camera);
     const x=(projected.x+1)*el.clientWidth/2,y=(1-projected.y)*el.clientHeight/2;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    projected.copy(centers[index]).multiplyScalar(scale).add(new T.Vector3().fromArray(offset)).project(camera);if(projected.z< -1||projected.z>1)return;
    targets.push({index,x:(projected.x+1)*el.clientWidth/2,y:(1-projected.y)*el.clientHeight/2,left,right,top,bottom});
   });
  }
  function animate() {
   frame=0;if(disposed||contextUnavailable||arActive||document.hidden)return;
   updateAccessibleLabel();if(!hover.hidden)updateHover(hoverIndex);
   const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;const current=latest.current;
   const target=T.MathUtils.clamp(Number.isFinite(current.explode)?current.explode:0,0,1),moving=Math.abs(amount-target)>.0001,settling=amount!==target;
   if(moving){amount=T.MathUtils.damp(amount,target,8,dt);dirty=true;}else if(settling){amount=target;dirty=true;}
   const changed=lastState?.visible!==current.visible||lastState?.selected!==current.selected||lastState?.isolate!==current.isolate;
   const bodyMotion=target===0&&amount===0;
   const motionEnabled=bodyMotion&&!!current.motion&&current.motion!=='none'&&!reduced.matches;
   const modelChanged=lastState?.motion!==current.motion||lastState?.age!==current.age||lastState?.healthyHabits!==current.healthyHabits;
   let layoutChanged=false;
   if(changed){visibleParts=visibleViewerParts(atlas.parts,current);const nextKey=visibleParts.map(part=>part.id).join(',')+':'+camera.aspect.toFixed(4);
    if(nextKey!==layoutKey){cells=createExplosionLayout(visibleParts,camera.aspect).cells;layoutKey=nextKey;layoutChanged=true;}}
   if(changed||moving||settling||modelChanged||motionEnabled||lastExtent<0){
    const visible=new Set(visibleParts.map(part=>part.id)),selection=new Set(current.selected);
    atlas.parts.forEach((part,index)=>{
     const center=centers[index],exploded=partExplosionOffset([center.x,center.y,center.z],cells.get(part.id),amount,systemIndex.get(part.system)??0,SYSTEMS.length);
     const motion=getPartMotion(part,{motion:bodyMotion?current.motion??'none':'none',age:bodyMotion?current.age??30:30,healthyHabits:current.healthyHabits??false,time:elapsed,reducedMotion:reduced.matches});
     const pose=composePartTransform([center.x,center.y,center.z],exploded,motion),scale=pose.scale;
     const offset=offsets[index];offset[0]=pose.translation[0];offset[1]=pose.translation[1];offset[2]=pose.translation[2];
     scales[index]=scale;scaleById.set(part.id,scale);data.set([offset[0],offset[1],offset[2],visible.has(part.id)?1:0],index*4);selectedData[index*4]=isSinglePartHighlighted(part.id,selection)?255:0;
     motionData[index*4]=scale;motionData[index*4+1]=pose.signal;
     markerPositions.set(visible.has(part.id)?[center.x*scale+offset[0],center.y*scale+offset[1],center.z*scale+offset[2]]:[10000,10000,10000],index*3);
     const mesh=pickers[index];if(mesh){mesh.position.fromArray(offset);mesh.scale.setScalar(scale);mesh.updateMatrix();mesh.updateMatrixWorld(true);}
    });
    renderBatches.forEach(batch=>{batch.mesh.visible=batch.partIndices.some(index=>data[index*4+3]>.5);});
    currentBounds=unionViewerBounds(visibleParts,offsetById,scaleById);partTexture.needsUpdate=selectionTexture.needsUpdate=motionTexture.needsUpdate=true;markerGeometry.attributes.position.needsUpdate=true;
    lastState=current;lastExtent=amount;dirty=true;
   }
   const sectionKey=JSON.stringify(current.section||null);if(sectionKey!==lastSectionKey||changed||moving||settling||modelChanged||motionEnabled){updateSection();lastSectionKey=sectionKey;dirty=true;}
   const reset=current.view!==lastView||current.reset!==lastReset;
   if(reset){const smooth=lastReset>=0;focusActive=false;fit(current.view,smooth);lastView=current.view;lastReset=current.reset;}
   if(lastIsolate&&!current.isolate){focusActive=false;fit(current.view,true);}
   if(target!==lastExplode&&!current.isolate){focusActive=false;lastExplode=target;}
   if(layoutChanged&&!reset&&!current.isolate&&!focusActive&&!moving&&!settling)fit(current.view,true);
   if((moving||settling)&&!current.isolate)fit(amount>.5?'front':current.view);
   const requestedFocus=(current.focus??0)!==lastFocus;lastFocus=current.focus??0;
   if((requestedFocus&&!reset&&current.selected.length)||current.isolate)focusActive=true;
   if(!current.selected.length)focusActive=false;
   const focusKey=current.selected.join(',')+':'+current.isolate+':'+current.focus+':'+current.inspectorOpen+':'+viewportVersion;
   if(focusActive&&(focusKey!==lastFocusKey||moving||settling||modelChanged))focusSelected(!moving&&!settling);
   lastFocusKey=focusKey;lastIsolate=current.isolate;
   if(tween){const factor=Math.min(1,(performance.now()-tween.started)/380),eased=1-Math.pow(1-factor,3);
    camera.position.lerpVectors(tween.fromPosition,new T.Vector3().fromArray(tween.to.position),eased);controls.target.lerpVectors(tween.fromTarget,new T.Vector3().fromArray(tween.to.target),eased);
    if(factor>=1){applyLimits(tween.to);tween=null;}dirty=true;}
   controls.enableRotate=amount<.8;controls.mouseButtons.LEFT=amount<.8?T.MOUSE.ROTATE:T.MOUSE.PAN;controls.touches.ONE=amount<.8?T.TOUCH.ROTATE:T.TOUCH.PAN;
   ground.visible=platform.visible=ring.visible=innerRing.visible=atlas.source==='BodyParts3D'&&amount<.5&&!current.isolate&&!focusActive;
   markers.visible=amount>.75;controls.autoRotate=shouldAutoRotate(current.rotate,amount,reduced.matches);controls.autoRotateSpeed=.65;
   controls.update();if(controls.autoRotate)dirty=true;
   if(dirty){renderer.render(scene,camera);projectTargets();dirty=false;}
   if(moving||tween||controls.autoRotate||motionEnabled)schedule();
  }
  const visibility=()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;}else{clock.getDelta();dirty=true;schedule();}};
  document.addEventListener('visibilitychange',visibility);
  const motionPreference=()=>{lastState=null;dirty=true;schedule();};reduced.addEventListener('change',motionPreference);
  const contextLost=(event:Event)=>{event.preventDefault();contextUnavailable=true;controls.enabled=false;hover.hidden=true;if(frame)cancelAnimationFrame(frame);frame=0;publishARCapabilities();onError(message('The 3D session was paused by your device. Reload to continue.','أوقف الجهاز العرض ثلاثي الأبعاد مؤقتًا. أعد تحميل العارض إذا لم تعد الرسوم.'));};
  const contextRestored=()=>{contextUnavailable=false;controls.enabled=!arActive;lastState=null;dirty=true;if(ready)onError('');publishARCapabilities();schedule();};
  renderer.domElement.addEventListener('webglcontextlost',contextLost);renderer.domElement.addEventListener('webglcontextrestored',contextRestored);
  function createARSnapshot():AnatomyARSnapshot {
   if(!ready||!currentBounds)throw new Error('AR_MODEL_NOT_READY');
   const snapshotScene=new T.Scene(),placement=new T.Group(),models=new T.Group();snapshotScene.environment=scene.environment;snapshotScene.add(placement);placement.add(models);
   scene.children.forEach(object=>{if(object instanceof T.Light)snapshotScene.add(object.clone());});
   const stateCopy=new T.DataTexture(data.slice(),width,1,T.RGBAFormat,T.FloatType),motionCopy=new T.DataTexture(motionData.slice(),width,1,T.RGBAFormat,T.FloatType),selectionCopy=new T.DataTexture(new Uint8Array(width*4),width,1);
   stateCopy.needsUpdate=motionCopy.needsUpdate=selectionCopy.needsUpdate=true;
   const clonedMaterials=new Map<T.Material,T.Material>(),planes:{material:T.Material;source:T.Plane[]|null}[]=[];
   renderBatches.forEach(batch=>{if(!batch.mesh.visible)return;
    const original=batch.mesh.material as T.Material;let material=clonedMaterials.get(original);
    if(!material){material=original.clone();const compile=original.onBeforeCompile;
     material.onBeforeCompile=(shader,activeRenderer)=>{compile.call(original,shader,activeRenderer);shader.uniforms.partState.value=stateCopy;shader.uniforms.selectionState.value=selectionCopy;shader.uniforms.motionState.value=motionCopy;};
     clonedMaterials.set(original,material);planes.push({material,source:original.clippingPlanes?.map(plane=>plane.clone())??null});}
    const mesh=new T.Mesh(batch.mesh.geometry,material);mesh.frustumCulled=false;models.add(mesh);
   });
   const center=new T.Vector3((currentBounds.min[0]+currentBounds.max[0])/2,(currentBounds.min[1]+currentBounds.max[1])/2,(currentBounds.min[2]+currentBounds.max[2])/2);
   models.position.set(-center.x,-currentBounds.min[1],-center.z);
   const standOff=Math.max(1.2,(currentBounds.max[0]-currentBounds.min[0])*.8);let released=false;
   return {scene:snapshotScene,place(xrCamera){
    const origin=new T.Vector3().setFromMatrixPosition(xrCamera.matrixWorld),direction=new T.Vector3(0,0,-1).transformDirection(xrCamera.matrixWorld);direction.y=0;if(direction.lengthSq()<.001)direction.set(0,0,-1);direction.normalize();
    placement.position.set(origin.x+direction.x*standOff,0,origin.z+direction.z*standOff);placement.rotation.y=Math.atan2(-direction.x,-direction.z);snapshotScene.updateMatrixWorld(true);
    planes.forEach(entry=>{entry.material.clippingPlanes=entry.source?.map(plane=>plane.clone().applyMatrix4(models.matrixWorld))??null;entry.material.needsUpdate=true;});
   },dispose(){if(released)return;released=true;clonedMaterials.forEach(material=>material.dispose());stateCopy.dispose();motionCopy.dispose();selectionCopy.dispose();snapshotScene.environment=null;}};
  }
  let savedCamera:T.PerspectiveCamera|null=null,savedTarget:T.Vector3|null=null,savedControls=true;
  const ar=createAnatomyAR({renderer,camera,createSnapshot:createARSnapshot,
   onCapabilities(capabilities){arCapabilities=capabilities;publishARCapabilities();},
   message:kind=>kind==='unsupported'?message('Native AR requires a supported browser, HTTPS and immersive AR hardware.','الواقع المعزز يحتاج متصفحًا وجهازًا داعمين واتصالًا آمنًا.'):message('The AR session could not start. The regular viewer has been restored.','تعذّر بدء الواقع المعزز. أُعيد العرض المعتاد.'),
   onActive(active){if(active){savedCamera=camera.clone();savedTarget=controls.target.clone();savedControls=controls.enabled;arActive=true;controls.enabled=false;hover.hidden=true;if(frame)cancelAnimationFrame(frame);frame=0;}
    else{if(savedCamera)camera.copy(savedCamera,false);if(savedTarget)controls.target.copy(savedTarget);savedCamera=null;savedTarget=null;arActive=false;controls.enabled=savedControls&&!contextUnavailable;lastState=null;dirty=true;clock.getDelta();schedule();}}
  });
  resize();schedule();
  return()=>{disposed=true;wake.current=()=>{};abort.abort();if(frame)cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
   document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',motionPreference);
   renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',cancel);
   renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored);
   const release=()=>{geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());
    scene.traverse(object=>{if(object instanceof T.Mesh&&!geometries.includes(object.geometry)){object.geometry.dispose();const objectMaterials=Array.isArray(object.material)?object.material:[object.material];objectMaterials.forEach(material=>material.dispose());}});
    env.dispose();partTexture.dispose();selectionTexture.dispose();motionTexture.dispose();markerGeometry.dispose();markerMaterial.dispose();hover.remove();renderer.dispose();renderer.domElement.remove();};
   void ar.dispose().catch(()=>{}).finally(release);};
 },[atlas]);
 return <div className="scene" ref={host}/>;
}
