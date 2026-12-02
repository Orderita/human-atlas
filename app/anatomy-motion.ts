import type {Part,SceneState} from './anatomy';

export type MotionOptions = Pick<SceneState,'motion'|'age'|'healthyHabits'> & {time:number;reducedMotion:boolean};
export const MOTION_SCOPE_AR='حركة توضيحية للمذاكرة، وليست قياسًا لوظائف الأعضاء. مؤشر العمر مقارنة مرئية غير معايرة ولا يتنبأ بجسم شخص أو أثر عاداته.';

/** Deliberately uncalibrated teaching poses. Never alter source buffers. */
export function getPartMotion(part:Pick<Part,'system'|'name'|'bounds'>,options:MotionOptions):{translation:[number,number,number];scale:number;signal:number}{
 const age=Number.isFinite(options.age)?Math.min(85,Math.max(20,options.age!)):30;
 const time=Number.isFinite(options.time)?Math.max(0,options.time):0;
 const center=part.bounds[0].map((n,i)=>(n+part.bounds[1][i])/2);
 const translation:[number,number,number]=[0,0,0];
 let scale=1,signal=0;
 // One bounded uncalibrated pose shows why a single adult reference is not an age atlas.
 // These small offsets are visual cues, not epidemiological rates or predictions.
 const progression=Math.max(0,(age-30)/55),posture=progression*(options.healthyHabits?.45:1);
 if(center[1]>.85){translation[2]+=(center[1]-.85)*posture*.045;translation[1]-=(center[1]-.85)*posture*.012;}
 if(part.system==='muscular')scale-=progression*(options.healthyHabits?.01:.025);
 if(options.reducedMotion)return {translation,scale,signal};
 const mode=options.motion??'none';
 if(mode==='heartbeat'&&part.system==='cardiac'){
  const pulse=Math.pow(Math.max(0,Math.sin(time*Math.PI*2)),8);
  scale*=1-.025*pulse;signal=pulse*.25;
 }else if(mode==='breathing'&&(part.system==='respiratory'||/diaphragm|حجاب/i.test(part.name))){
  const breath=(1-Math.cos(time*Math.PI*.5))/2;
  scale*=1+.025*breath;translation[1]+=.003*breath;
 }else if(mode==='blood-flow'&&(part.system==='arterial'||part.system==='venous'||part.system==='cardiac')){
  signal=(Math.sin(time*3.2-center[1]*8)+1)*.3;
 }else if(mode==='nerve-signal'&&(part.system==='nervous'||part.system==='sensory')){
  signal=Math.pow(Math.max(0,Math.sin(time*2.8-center[1]*9)),6)*.65;
 }
 return {translation,scale,signal};
}
