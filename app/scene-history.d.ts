import type {SceneState} from './anatomy';
export interface SceneHistory {past:SceneState[];present:SceneState;future:SceneState[];limit:number;lastGroup:string;lastTime:number}
export function createSceneHistory(initial:SceneState,limit?:number):SceneHistory;
export function pushSceneHistory(history:SceneHistory,next:SceneState,group?:string,now?:number):SceneHistory;
export function undoSceneHistory(history:SceneHistory):SceneHistory;
export function redoSceneHistory(history:SceneHistory):SceneHistory;
