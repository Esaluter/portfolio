import type { EffectsQuality, Lang, Point, SceneId } from '../../config';

const KEY='portfolio-v2-save'; export const SAVE_VERSION=4;
export type SaveState={version:4;updatedAt:number;language:Lang;scene:SceneId;position:Point;camera:{scrollX:number;scrollY:number;zoom:number};audio:{enabled:boolean;volume:number};effects:EffectsQuality;secrets:string[];findings:string[];visited:SceneId[];introSeen:boolean};
export const defaultSave=():SaveState=>({version:SAVE_VERSION,updatedAt:Date.now(),language:'ru',scene:'green-valley',position:{x:1190,y:1170},camera:{scrollX:0,scrollY:0,zoom:.86},audio:{enabled:false,volume:.68},effects:'full',secrets:[],findings:[],visited:['green-valley'],introSeen:false});
export function validateSave(value:unknown):SaveState|null{if(!value||typeof value!=='object')return null;const raw={...(value as Record<string,unknown>)};if(raw.version===2){raw.findings=Array.isArray(raw.secrets)?[...raw.secrets]:[];raw.version=3;}if(raw.version===3){raw.effects=raw.effects===false?'off':'full';raw.version=4;}const v=raw as Partial<SaveState>;if(v.version!==SAVE_VERSION||!['ru','en'].includes(v.language??'')||!['green-valley','archive-room','forest-trail','technology-quarter','festival-hollow','industrial-harbor'].includes(v.scene??'')||!v.position||!Number.isFinite(v.position.x)||!Number.isFinite(v.position.y)||!v.audio||typeof v.audio.enabled!=='boolean'||!['full','reduced','off'].includes(v.effects??'')||!Array.isArray(v.secrets)||!Array.isArray(v.findings)||!Array.isArray(v.visited))return null;return v as SaveState;}
export function loadSave():SaveState|null{try{return validateSave(JSON.parse(localStorage.getItem(KEY)??'null'));}catch{return null;}}
export function writeSave(next:SaveState){try{localStorage.setItem(KEY,JSON.stringify({...next,updatedAt:Date.now()}));}catch{/* private mode */}}
export function patchSave(patch:Partial<SaveState>){const current=loadSave()??defaultSave();writeSave({...current,...patch,version:SAVE_VERSION});}
export function clearSave(){try{localStorage.removeItem(KEY);}catch{/* private mode */}}
export function hasSave(){return Boolean(loadSave());}
