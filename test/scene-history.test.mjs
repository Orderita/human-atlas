import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneHistory,pushSceneHistory,undoSceneHistory,redoSceneHistory} from '../app/scene-history.js';

const initial={explode:0,visible:['skeletal','muscular'],selected:[],isolate:false,view:'front',rotate:false,reset:0,focus:0,motion:'none',age:30,healthyHabits:false,section:{enabled:false,axis:'x',position:.5}};

test('real scene changes undo and redo selection, layer, clipping and simulation state',()=>{
 let h=createSceneHistory(initial);
 const selected={...initial,selected:['FJ3145'],isolate:true,visible:['urinary'],section:{enabled:true,axis:'y',position:.7},age:65,motion:'breathing',healthyHabits:true};
 h=pushSceneHistory(h,selected);
 assert.deepEqual(h.present,selected);assert.equal(h.past.length,1);
 const undone=undoSceneHistory(h);assert.deepEqual(undone.present,initial);assert.equal(undone.future.length,1);
 assert.deepEqual(redoSceneHistory(undone).present,selected);
 selected.visible.push('cardiac');selected.section.position=.1;
 assert.deepEqual(h.present.visible,['urinary']);assert.equal(h.present.section.position,.7);
});

test('bounded history truncates old states and a new branch discards redo states',()=>{
 let h=createSceneHistory(initial,3);
 for(let i=1;i<=8;i++)h=pushSceneHistory(h,{...h.present,age:30+i});
 assert.equal(h.past.length,3);
 h=undoSceneHistory(h);assert.equal(h.present.age,37);assert.equal(h.future.length,1);
 h=pushSceneHistory(h,{...h.present,age:70});assert.equal(h.future.length,0);assert.equal(redoSceneHistory(h),h);
 assert.equal(h.past.length,3);
});

test('slider changes coalesce within a gesture but retain a reversible baseline',()=>{
 let h=createSceneHistory(initial);
 h=pushSceneHistory(h,{...initial,explode:.1},'explode',100);
 h=pushSceneHistory(h,{...initial,explode:.2},'explode',200);
 h=pushSceneHistory(h,{...initial,explode:.3},'explode',300);
 assert.equal(h.past.length,1);assert.equal(undoSceneHistory(h).present.explode,0);
 h=pushSceneHistory(h,{...initial,explode:.5},'explode',900);
 assert.equal(h.past.length,2);assert.equal(undoSceneHistory(h).present.explode,.3);
 assert.equal(pushSceneHistory(h,{...h.present}),h,'a no-op adds no history entry');
});
