import { getSceneConfig, type Point, type SceneId } from '../../config';
import { loadSave } from './saveState';

const STORAGE_KEY = 'portfolio-v2-transition';

export type TransitionState = {
  scene: SceneId;
  entrance: string;
  position?: Point;
  camera?: { scrollX: number; scrollY: number; zoom: number };
  language?: 'ru'|'en';
  sourceScene?: SceneId;
  externalApp?: string;
  objectId?: string;
};

export function validateTransition(value: unknown): TransitionState | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<TransitionState>;
  if (typeof candidate.scene !== 'string' || typeof candidate.entrance !== 'string') return null;
  const scene = getSceneConfig(candidate.scene);
  if (scene.id !== candidate.scene || !scene.entrances[candidate.entrance]) return null;
  if(candidate.position&&(!Number.isFinite(candidate.position.x)||!Number.isFinite(candidate.position.y)))return null;
  return candidate as TransitionState;
}

export function saveTransition(state: TransitionState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage may be disabled */ }
}

export function loadTransition(): TransitionState | null {
  try { return validateTransition(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')); } catch { return null; }
}

export function clearTransition() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be disabled */ }
}

export function resolveSpawn(sceneId: SceneId, entrance?: string): Point {
  const scene = getSceneConfig(sceneId);
  return (entrance && scene.entrances[entrance]) || scene.spawn;
}

export function getInitialRoute(): TransitionState {
  const params = new URLSearchParams(window.location.search);
  const returned = params.get('returnFrom');
  const saved = loadTransition();
  if (returned && saved?.externalApp === returned) {
    clearTransition();
    params.delete('returnFrom');
    const search = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`);
    return saved;
  }
  const save=loadSave();
  if(save)return{scene:save.scene,entrance:Object.keys(getSceneConfig(save.scene).entrances)[0],position:save.position,camera:save.camera,language:save.language};
  return { scene: 'green-valley', entrance: 'home' };
}
