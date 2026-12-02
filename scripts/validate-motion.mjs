import assert from 'node:assert/strict';
import {getPartMotion} from '../app/anatomy-motion.ts';
const p={system:'cardiac',name:'heart',bounds:[[-.1,1,-.1],[.1,1.2,.1]]};
const neutral={translation:[0,0,0],scale:1,signal:0};
assert.deepEqual(getPartMotion(p,{motion:'none',age:30,time:500,reducedMotion:false}),neutral);
assert.deepEqual(getPartMotion(p,{motion:'heartbeat',age:30,time:500,reducedMotion:true}),neutral);
const pulse=getPartMotion(p,{motion:'heartbeat',age:30,time:.25,reducedMotion:false});
assert.ok(pulse.scale<1&&pulse.scale>=.975);assert.ok(pulse.signal>0);
assert.deepEqual(getPartMotion(p,{motion:'none',age:30,time:.25,reducedMotion:false}),neutral);
for(const age of [20,30,85,1000,NaN])for(const time of [0,.25,100,NaN])for(const motion of ['none','heartbeat','breathing','blood-flow','nerve-signal']){
 const r=getPartMotion(p,{motion,age,time,reducedMotion:false});
 assert.ok([...r.translation,r.scale,r.signal].every(Number.isFinite));assert.ok(r.scale>.9&&r.scale<1.1);assert.ok(r.signal>=0&&r.signal<=1);
}
const source=JSON.stringify(p);getPartMotion(p,{motion:'heartbeat',age:85,time:.25,reducedMotion:false});assert.equal(JSON.stringify(p),source);
assert.deepEqual(getPartMotion(p,{age:85,motion:'none',time:0,reducedMotion:false}),getPartMotion(p,{age:1000,motion:'none',time:0,reducedMotion:false}));
console.log('Motion: reversible neutral pose, reduced motion, finite bounded effects, age limits, and immutable source passed.');
