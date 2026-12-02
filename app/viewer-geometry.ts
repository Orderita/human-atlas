import type {Part, SceneState} from './anatomy';

export type Vector3Tuple = [number, number, number];
export interface ViewerBounds {min:Vector3Tuple;max:Vector3Tuple}
export interface ViewerInsets {top:number;right:number;bottom:number;left:number}
export interface ViewerSection {enabled:boolean;axis:'x'|'y'|'z';position:number;normal:Vector3Tuple;constant:number}
export interface InventoryCell {x:number;y:number}
const clamp = (value:number, min:number, max:number) => Math.max(min, Math.min(max, value));
const finite = (value:number, fallback:number) => Number.isFinite(value) ? value : fallback;

/** One affine pose is shared by the GPU texture, picker matrix and bounds. */
export function composePartTransform(center:readonly number[], explosion:readonly number[], motion:{translation:readonly number[];scale:number;signal:number}) {
  const scale = clamp(finite(motion.scale, 1), .5, 1.5);
  return {scale, signal:clamp(finite(motion.signal, 0), 0, 1),
    translation:center.map((value, axis) => explosion[axis] + finite(motion.translation[axis], 0) + value * (1 - scale)) as Vector3Tuple};
}

/** Match the upstream rule: an explicit selection stays visible outside isolation. */
export function visibleViewerParts(parts:readonly Part[], state:Pick<SceneState,'visible'|'selected'|'isolate'>) {
  const visible = new Set(state.visible), selected = new Set(state.selected);
  return parts.filter(part => state.isolate ? selected.has(part.id) : visible.has(part.system) || selected.has(part.id));
}

/** Compound selections retain their source palette while remaining selected. */
export function isSinglePartHighlighted(partId:string, selection:ReadonlySet<string>) {
  return selection.size === 1 && selection.has(partId);
}

/** Isolated organs have the same explicit rotation control as the full body. */
export function shouldAutoRotate(rotate:boolean, extent:number, reducedMotion:boolean) {
  return rotate && extent < .4 && !reducedMotion;
}

/** At 100% every part uses its own upstream inventory cell, never a system cell. */
export function partExplosionOffset(center:readonly number[], cell:InventoryCell|undefined, extent:number, systemIndex:number, systemCount:number):Vector3Tuple {
  const amount = clamp(finite(extent, 0), 0, 1);
  const angle = Math.max(0, systemIndex) / Math.max(1, systemCount) * Math.PI * 2;
  const separated:Vector3Tuple = [Math.sin(angle) * .48, (center[1] - .85) * .28, Math.cos(angle) * .48];
  if (amount <= .45) return separated.map(value => value * amount / .45) as Vector3Tuple;
  const target = cell ? [cell.x - center[0], cell.y + .85 - center[1], -center[2]] : [0, 0, 0];
  const factor = (amount - .45) / .55;
  return separated.map((value, index) => value + (target[index] - value) * factor) as Vector3Tuple;
}

export function unionViewerBounds(parts:readonly Part[], offsets?:ReadonlyMap<string,readonly number[]>, scales?:ReadonlyMap<string,number>):ViewerBounds|null {
  if (!parts.length) return null;
  const min:Vector3Tuple = [Infinity, Infinity, Infinity], max:Vector3Tuple = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    const offset = offsets?.get(part.id);
    const scale = scales?.get(part.id) ?? 1;
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis], part.bounds[0][axis] * scale + (offset?.[axis] || 0));
      max[axis] = Math.max(max[axis], part.bounds[1][axis] * scale + (offset?.[axis] || 0));
    }
  }
  return {min, max};
}

/** The visual cut keeps coordinates at or below the slider's current world plane. */
export function viewerSection(bounds:ViewerBounds|null, section?:{enabled:boolean;axis:'x'|'y'|'z';position:number}):ViewerSection|null {
  if (!bounds || !section?.enabled) return null;
  const axis = section.axis === 'x' || section.axis === 'z' ? section.axis : 'y';
  const index = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const position = clamp(finite(section.position, .5), 0, 1);
  const normal:Vector3Tuple = [0, 0, 0]; normal[index] = -1;
  return {enabled:true, axis, position, normal, constant:bounds.min[index] + (bounds.max[index] - bounds.min[index]) * position};
}

export function pointInViewerSection(point:readonly number[], section:ViewerSection|null) {
  return !section || point[0] * section.normal[0] + point[1] * section.normal[1] + point[2] * section.normal[2] + section.constant >= -1e-7;
}

export function boundsInViewerSection(bounds:ViewerBounds, section:ViewerSection|null) {
  if (!section) return true;
  const axis = section.axis === 'x' ? 0 : section.axis === 'y' ? 1 : 2;
  return bounds.min[axis] <= section.constant + 1e-7;
}

function normalize(value:readonly number[]):Vector3Tuple {
  const length = Math.hypot(value[0], value[1], value[2]);
  return length > 1e-8 ? [value[0] / length, value[1] / length, value[2] / length] : [0, 0, 1];
}
const dot = (a:readonly number[], b:readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Fit all eight corners into the unobscured viewport, including model depth. */
export function frameViewerBounds(bounds:ViewerBounds, viewport:{width:number;height:number;insets:ViewerInsets}, direction:readonly number[] = [0,.02,1], inventory = false) {
  const width = Math.max(1, finite(viewport.width, 1)), height = Math.max(1, finite(viewport.height, 1));
  const insets = {...viewport.insets};
  for (const side of ['left','right'] as const) insets[side] = clamp(finite(insets[side], 0), 0, width - 1);
  for (const side of ['top','bottom'] as const) insets[side] = clamp(finite(insets[side], 0), 0, height - 1);
  const horizontal = insets.left + insets.right, vertical = insets.top + insets.bottom;
  if (horizontal > width - 1) { const scale = (width - 1) / horizontal; insets.left *= scale; insets.right *= scale; }
  if (vertical > height - 1) { const scale = (height - 1) / vertical; insets.top *= scale; insets.bottom *= scale; }
  const forward = normalize(direction);
  let right = normalize([forward[2], 0, -forward[0]]);
  if (Math.abs(forward[1]) > .999) right = [1, 0, 0];
  const up = normalize([forward[1] * right[2] - forward[2] * right[1], forward[2] * right[0] - forward[0] * right[2], forward[0] * right[1] - forward[1] * right[0]]);
  const target = bounds.min.map((value, axis) => (value + bounds.max[axis]) / 2) as Vector3Tuple;
  const size = bounds.max.map((value, axis) => value - bounds.min[axis]);
  const radius = Math.max(.0001, Math.hypot(...size) / 2);
  const tanVertical = Math.tan(34 * Math.PI / 360);
  const tanX = tanVertical * Math.max(1, width - insets.left - insets.right) / height;
  const tanY = tanVertical * Math.max(1, height - insets.top - insets.bottom) / height;
  let distance = .0005;
  for (let corner = 0; corner < 8; corner += 1) {
    const relative = [0,1,2].map(axis => bounds[corner & (1 << axis) ? 'max' : 'min'][axis] - target[axis]);
    distance = Math.max(distance, dot(relative, forward) + Math.abs(dot(relative, right)) * 1.12 / tanX,
      dot(relative, forward) + Math.abs(dot(relative, up)) * 1.12 / tanY);
  }
  const minDistance = inventory ? .025 : Math.max(.0005, radius * 1.04);
  distance = Math.max(distance, minDistance * 1.15);
  return {target, position:target.map((value, axis) => value + forward[axis] * distance) as Vector3Tuple,
    distance, minDistance, maxDistance:Math.max(minDistance * 2, distance * 3),
    near:Math.max(.00001, Math.min(.005, radius * .01)), far:Math.max(10, distance * 5 + radius * 4),
    viewOffset:{x:(insets.right - insets.left) / 2, y:(insets.bottom - insets.top) / 2}, insets, radius};
}

// Illustrative tissue colours only; these are not scanned or diagnostic colours.
const COLORS:Record<string,number> = {skeletal:0xe4dbc4, muscular:0xb96f68, cardiac:0xae5c64, arterial:0xc0524b,
  venous:0x587c9d, nervous:0xd8bd79, respiratory:0xc49a8d, digestive:0xc99587, urinary:0xac6c5a,
  reproductive:0xb9958d, lymphatic:0x8e9e80, endocrine:0xc8ac83, integumentary:0xc6a48a, connective:0xd3d7c9, sensory:0xd4c7b5};
export function naturalPartColor(part:Pick<Part,'system'|'name'|'sourceColor'>) {
  if (typeof part.sourceColor === 'string' && /^#[a-f0-9]{6}$/i.test(part.sourceColor)) return parseInt(part.sourceColor.slice(1), 16);
  const name = part.name.toLowerCase();
  if (/\b(?:adrenal|suprarenal)\b/.test(name)) return 0xd4b16e;
  if (/\b(?:biliary|gallbladder)\b|hepatic duct|cystic duct/.test(name)) return 0x819568;
  if (/\bliver\b|hepatovenous segment/.test(name)) return 0x925547;
  if (/\bspleen\b/.test(name)) return 0x8b6076;
  if (/\bpancrea/.test(name)) return 0xd4b383;
  if (part.system === 'sensory') {
    if (/\b(?:iris|choroid)\b/.test(name)) return 0x87876e;
    if (/\b(?:sclera|cornea|lens|vitreous)\b/.test(name)) return 0xe1ddd0;
  }
  return COLORS[part.system] ?? 0xc99587;
}
