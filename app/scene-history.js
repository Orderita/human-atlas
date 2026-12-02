/** Bounded, immutable view history. Geometry and source metadata never enter it. */
const copy = state => ({...state,visible:[...state.visible],selected:[...state.selected],...(state.section?{section:{...state.section}}:{})});
export function createSceneHistory(initial, limit = 50) {
  return {past:[],present:copy(initial),future:[],limit:Math.max(1,Math.min(100,Math.floor(limit))),lastGroup:'',lastTime:0};
}
export function pushSceneHistory(history, next, group = '', now = Date.now()) {
  const state = copy(next);
  if (JSON.stringify(history.present) === JSON.stringify(state)) return history;
  const coalesce = group && group === history.lastGroup && now - history.lastTime >= 0 && now - history.lastTime < 500;
  return {...history,past:coalesce?history.past:[...history.past,copy(history.present)].slice(-history.limit),present:state,future:[],lastGroup:group,lastTime:now};
}
export function undoSceneHistory(history) {
  if (!history.past.length) return history;
  return {...history,past:history.past.slice(0,-1),present:copy(history.past[history.past.length-1]),future:[copy(history.present),...history.future].slice(0,history.limit),lastGroup:'',lastTime:0};
}
export function redoSceneHistory(history) {
  if (!history.future.length) return history;
  return {...history,past:[...history.past,copy(history.present)].slice(-history.limit),present:copy(history.future[0]),future:history.future.slice(1),lastGroup:'',lastTime:0};
}
