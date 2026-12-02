import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import * as T from 'three';

const load = async file => import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), {mode:'strip'})).toString('base64'));
const geometry = await load('./viewer-geometry.ts');
const {createExplosionLayout} = await load('./explosion-layout.ts');
const {getPartMotion} = await load('./anatomy-motion.ts');
const atlas = JSON.parse(fs.readFileSync(new URL('../public/models/atlas.json', import.meta.url), 'utf8'));
const allSystems = [...new Set(atlas.parts.map(part => part.system))];
const close = (a, b, epsilon = 1e-9) => assert.ok(Math.abs(a - b) < epsilon, `${a} ≠ ${b}`);

test('inventory preserves one distinct padded cell for every one of the 2234 original parts', () => {
  assert.equal(atlas.parts.length, 2234); assert.equal(allSystems.length, 15);
  const visible = geometry.visibleViewerParts(atlas.parts, {visible:allSystems, selected:[], isolate:false});
  const layout = createExplosionLayout(visible, 390 / 844);
  assert.equal(layout.cells.size, 2234);
  const rectangles = [];
  for (const part of visible) {
    const cell = layout.cells.get(part.id); assert.ok(cell, part.id);
    const center = part.bounds[0].map((value, axis) => (value + part.bounds[1][axis]) / 2);
    const offset = geometry.partExplosionOffset(center, cell, 1, allSystems.indexOf(part.system), allSystems.length);
    close(center[0] + offset[0], cell.x); close(center[1] + offset[1], cell.y + .85); close(center[2] + offset[2], 0);
    rectangles.push({left:cell.x - cell.width / 2, right:cell.x + cell.width / 2, top:cell.y - cell.height / 2, bottom:cell.y + cell.height / 2});
  }
  for (let a = 0; a < rectangles.length; a += 1) for (let b = a + 1; b < rectangles.length; b += 1) {
    const x = Math.min(rectangles[a].right, rectangles[b].right) - Math.max(rectangles[a].left, rectangles[b].left);
    const y = Math.min(rectangles[a].bottom, rectangles[b].bottom) - Math.max(rectangles[a].top, rectangles[b].top);
    assert.ok(x < 1e-9 || y < 1e-9, `inventory cells overlap: ${visible[a].id}, ${visible[b].id}`);
  }
});

test('part explosion is assembled at zero and uses independent cells within the same system', () => {
  const a = [0,.9,.1], b = [.1,.7,-.2];
  assert.deepEqual(geometry.partExplosionOffset(a, {x:2,y:3}, 0, 1, 15), [0,0,0]);
  assert.notDeepEqual(geometry.partExplosionOffset(a, {x:2,y:3}, 1, 1, 15), geometry.partExplosionOffset(b, {x:4,y:5}, 1, 1, 15));
  const before = geometry.partExplosionOffset(a, {x:2,y:3}, .45 - 1e-9, 1, 15);
  const after = geometry.partExplosionOffset(a, {x:2,y:3}, .45 + 1e-9, 1, 15);
  before.forEach((value, axis) => close(value, after[axis], 1e-6));
});

test('isolation and restoration filter source IDs without modifying atlas or prior visibility choices', () => {
  const source = JSON.stringify(atlas.parts), selected = [atlas.parts[0].id, atlas.parts[1].id];
  const state = {visible:['skeletal'], selected, isolate:false};
  const before = geometry.visibleViewerParts(atlas.parts, state).map(part => part.id);
  assert.deepEqual(geometry.visibleViewerParts(atlas.parts, {...state, isolate:true}).map(part => part.id), selected);
  assert.deepEqual(geometry.visibleViewerParts(atlas.parts, state).map(part => part.id), before);
  assert.deepEqual(state.visible, ['skeletal']); assert.equal(JSON.stringify(atlas.parts), source);
});

test('only a single selected mesh is tinted; compound heart and whole-organ selections retain their palette', () => {
  const heart=atlas.concepts.find(concept=>concept.name.toLowerCase()==='heart');
  assert.ok(heart && heart.elements.length>1);
  const compound=new Set(heart.elements),single=new Set([heart.elements[0]]),empty=new Set();
  for(const id of heart.elements)assert.equal(geometry.isSinglePartHighlighted(id,compound),false);
  assert.equal(geometry.isSinglePartHighlighted(heart.elements[0],single),true);
  assert.equal(geometry.isSinglePartHighlighted(heart.elements[1],single),false);
  assert.equal(geometry.isSinglePartHighlighted(heart.elements[0],empty),false);
  const wholeOrgan=new Set(Array.from({length:448},(_,index)=>'source-part-'+index));
  for(const id of wholeOrgan)assert.equal(geometry.isSinglePartHighlighted(id,wholeOrgan),false);
  const isolated=geometry.visibleViewerParts(atlas.parts,{visible:[],selected:heart.elements,isolate:true});
  assert.equal(isolated.length,compound.size,'all compound members remain visible and available for isolation/focus');
});

test('current displaced bounds and clip planes agree with visible points on all three axes', () => {
  const part = {id:'piece', bounds:[[0,0,0],[2,4,6]]};
  const bounds = geometry.unionViewerBounds([part], new Map([['piece', [10,20,30]]]));
  assert.deepEqual(bounds, {min:[10,20,30], max:[12,24,36]});
  for (const [axis, index] of [['x',0], ['y',1], ['z',2]]) {
    const plane = geometry.viewerSection(bounds, {enabled:true, axis, position:.5});
    const point = [11,22,33]; assert.equal(geometry.pointInViewerSection(point, plane), true);
    point[index] = bounds.max[index]; assert.equal(geometry.pointInViewerSection(point, plane), false);
    point[index] = bounds.min[index]; assert.equal(geometry.pointInViewerSection(point, plane), true);
    assert.equal(geometry.boundsInViewerSection({min:[40,40,40], max:[41,41,41]}, plane), false);
  }
  assert.equal(geometry.viewerSection(bounds, {enabled:false, axis:'y', position:.5}), null);
  assert.equal(geometry.unionViewerBounds([]), null);
});

test('explicit auto-rotation remains available for an isolated reference and stops for inventory or reduced motion',()=>{
  for(const state of [{rotate:true,isolate:false},{rotate:true,isolate:true}])assert.equal(geometry.shouldAutoRotate(state.rotate,0,false),true);
  assert.equal(geometry.shouldAutoRotate(false,0,false),false);
  assert.equal(geometry.shouldAutoRotate(true,1,false),false);
  assert.equal(geometry.shouldAutoRotate(true,0,true),false);
});

test('camera framing fits every corner into its unobscured portrait and landscape viewport', () => {
  const bounds = {min:[-.3,0,-.2], max:[.3,1.8,.2]};
  for (const viewport of [{width:390,height:844,insets:{top:222,right:20,bottom:318,left:20}},
    {width:1280,height:800,insets:{top:100,right:320,bottom:150,left:285}},
    {width:844,height:390,insets:{top:100,right:320,bottom:120,left:16}},
    {width:700,height:390,insets:{top:80,right:242,bottom:132,left:232}}]) {
    const frame = geometry.frameViewerBounds(bounds, viewport, [0,0,1]);
    const tan = Math.tan(34 * Math.PI / 360);
    for (let corner = 0; corner < 8; corner += 1) {
      const x = bounds[corner & 1 ? 'max':'min'][0] - frame.target[0];
      const y = bounds[corner & 2 ? 'max':'min'][1] - frame.target[1];
      const z = bounds[corner & 4 ? 'max':'min'][2] - frame.target[2];
      const depth = frame.distance - z;
      assert.ok(Math.abs(x) / depth / tan < (viewport.width - viewport.insets.left - viewport.insets.right) / viewport.height);
      assert.ok(Math.abs(y) / depth / tan < (viewport.height - viewport.insets.top - viewport.insets.bottom) / viewport.height);
    }
    assert.ok(frame.minDistance >= frame.radius); assert.ok(frame.minDistance < frame.distance);
    assert.ok(frame.maxDistance > frame.distance); assert.ok(frame.near > 0 && frame.far > frame.distance);
  }
});

test('tiny isolated parts get a proportional near plane and inventory remains zoomable', () => {
  const viewport = {width:390,height:844,insets:{top:100,right:16,bottom:160,left:16}};
  const tiny = geometry.frameViewerBounds({min:[0,0,0], max:[.001,.001,.001]}, viewport);
  assert.ok(tiny.near < .0001); assert.ok(tiny.minDistance < .005);
  const inventory = geometry.frameViewerBounds({min:[-10,-10,0], max:[10,10,1]}, viewport, [0,0,1], true);
  assert.equal(inventory.minDistance, .025); assert.ok(inventory.maxDistance < 1000);
});

test('Three camera projection confirms unobscured corner framing for front, back, side and oblique views', () => {
  const bounds={min:[-.3,0,-.2],max:[.3,1.8,.2]};
  for(const viewport of [{width:390,height:844,insets:{top:222,right:20,bottom:318,left:20}},
    {width:1280,height:800,insets:{top:100,right:320,bottom:150,left:285}}])for(const direction of [[0,.02,1],[0,.02,-1],[1,.02,0],[.35,.06,1]]){
    const frame=geometry.frameViewerBounds(bounds,viewport,direction);
    const camera=new T.PerspectiveCamera(34,viewport.width/viewport.height,frame.near,frame.far);
    camera.setViewOffset(viewport.width,viewport.height,frame.viewOffset.x,frame.viewOffset.y,viewport.width,viewport.height);
    camera.position.fromArray(frame.position);camera.lookAt(new T.Vector3().fromArray(frame.target));camera.updateMatrixWorld(true);
    for(let corner=0;corner<8;corner++){
      const point=new T.Vector3(bounds[corner&1?'max':'min'][0],bounds[corner&2?'max':'min'][1],bounds[corner&4?'max':'min'][2]).project(camera);
      const x=(point.x+1)*viewport.width/2,y=(1-point.y)*viewport.height/2;
      assert.ok(x>=viewport.insets.left&&x<=viewport.width-viewport.insets.right);
      assert.ok(y>=viewport.insets.top&&y<=viewport.height-viewport.insets.bottom);
    }
  }
});

test('motion poses share the exact center-scaled transform between shader data, picker bounds and clipping', () => {
  const part = atlas.parts.find(part => part.system === 'cardiac');
  assert.ok(part);
  const center = part.bounds[0].map((value, axis) => (value + part.bounds[1][axis]) / 2), exploded = [.2,-.1,.3];
  for (const time of [0,.125,.25,1.7]) {
    const motion = getPartMotion(part, {motion:'heartbeat',age:85,healthyHabits:false,time,reducedMotion:false});
    const pose = geometry.composePartTransform(center, exploded, motion);
    const box = geometry.unionViewerBounds([part], new Map([[part.id,pose.translation]]), new Map([[part.id,pose.scale]]));
    for (let corner = 0; corner < 8; corner += 1) {
      const original = [0,1,2].map(axis => part.bounds[corner & (1 << axis) ? 1:0][axis]);
      const world = original.map((value, axis) => value * pose.scale + pose.translation[axis]);
      const expected = original.map((value, axis) => center[axis] + (value - center[axis]) * motion.scale + exploded[axis] + motion.translation[axis]);
      world.forEach((value, axis) => {close(value, expected[axis]);assert.ok(value >= box.min[axis]-1e-9 && value <= box.max[axis]+1e-9);});
    }
    const section = geometry.viewerSection(box, {enabled:true,axis:'y',position:.5});
    assert.equal(geometry.pointInViewerSection(box.min, section), true);
    assert.equal(geometry.pointInViewerSection(box.max, section), false);
  }
  const neutral = getPartMotion(part, {motion:'none',age:30,healthyHabits:false,time:10,reducedMotion:false});
  assert.deepEqual(geometry.composePartTransform(center, [0,0,0], neutral), {scale:1,signal:0,translation:[0,0,0]});
});

test('illustrative tissue colors distinguish original systems and preserve adrenal versus liver contrasts', () => {
  const colors = allSystems.map(system => geometry.naturalPartColor({system,name:'unclassified source part'}));
  assert.equal(new Set(colors).size, 15);
  for (const value of colors) assert.ok(Number.isInteger(value) && value >= 0 && value <= 0xffffff);
  assert.notEqual(geometry.naturalPartColor({system:'endocrine',name:'left adrenal gland'}), geometry.naturalPartColor({system:'urinary',name:'left kidney'}));
  assert.notEqual(geometry.naturalPartColor({system:'digestive',name:'liver'}), geometry.naturalPartColor({system:'digestive',name:'spleen'}));
  assert.equal(geometry.naturalPartColor({system:'digestive',name:'liver',sourceColor:'#1256Ab'}), 0x1256ab);
  assert.equal(geometry.naturalPartColor({system:'digestive',name:'liver',sourceColor:'url(invalid)'}), geometry.naturalPartColor({system:'digestive',name:'liver'}));
});
