import { animalTypesConfig, worldConfig, worldEditorAsset, type Point } from '../../config';
import { pointInPolygon } from './pathfinding';
import {
  editorAnimalData, type EditorAnimalBehavior, type EditorAnimalTerritory, type EditorLayout, type EditorObject,
} from './worldEditorModel';

export type AnimalRuntimeStateId = 'idle' | 'walk' | 'run' | 'sit' | 'sleep' | 'flee' | 'approach'
  | 'perched' | 'takeoff' | 'flying' | 'landing';

export function animalStateDuration(state: AnimalRuntimeStateId, activity: number, random: () => number) {
  const active = activity / 100;
  if (state === 'sleep') return 6500 + random() * 8500;
  if (state === 'sit') return 2600 + random() * 4200;
  if (state === 'idle') return 1400 + random() * (4200 - active * 1800);
  if (state === 'flee' || state === 'approach') return 2400 + random() * 2200;
  return 7000 + random() * 5000;
}

export function defaultAnimalBehavior(animal: EditorObject): EditorAnimalBehavior {
  const source = worldEditorAsset(animal.assetId)?.source;
  const defaults = source?.kind === 'animal' ? animalTypesConfig[source.type].behavior : animalTypesConfig.fox.behavior;
  return {
    animalId: animal.id, mode: 'resident', territoryIds: [],
    ...defaults, allowWalk: true, allowRest: true, allowSleep: true, reactToPlayer: true, autonomous: true,
  };
}

export function animalBehaviorFor(layout: EditorLayout, animal: EditorObject) {
  const data = editorAnimalData(layout);
  const stored = data.behaviors.find(behavior => behavior.animalId === animal.id);
  const groupId = stored?.groupId ?? data.groups.find(group => group.animalIds.includes(animal.id))?.id;
  return { ...(stored ?? defaultAnimalBehavior(animal)), ...(groupId ? { groupId } : {}) };
}

export function territoryContainsPoint(territory: EditorAnimalTerritory, point: Point) {
  return territory.shape === 'circle'
    ? Math.hypot(point.x - territory.center.x, point.y - territory.center.y) <= territory.radius
    : pointInPolygon(point, territory.points);
}

export function randomPointInTerritory(territory: EditorAnimalTerritory, random: () => number): Point {
  if (territory.shape === 'circle') {
    const angle = random() * Math.PI * 2; const radius = Math.sqrt(random()) * territory.radius;
    return { x: territory.center.x + Math.cos(angle) * radius, y: territory.center.y + Math.sin(angle) * radius };
  }
  const minX = Math.min(...territory.points.map(point => point.x)); const maxX = Math.max(...territory.points.map(point => point.x));
  const minY = Math.min(...territory.points.map(point => point.y)); const maxY = Math.max(...territory.points.map(point => point.y));
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const point = { x: minX + random() * (maxX - minX), y: minY + random() * (maxY - minY) };
    if (territoryContainsPoint(territory, point)) return point;
  }
  return { x: territory.points.reduce((sum, point) => sum + point.x, 0) / territory.points.length, y: territory.points.reduce((sum, point) => sum + point.y, 0) / territory.points.length };
}

export function effectiveAnimalTerritories(layout: EditorLayout, behavior: EditorAnimalBehavior) {
  const data = editorAnimalData(layout);
  const group = behavior.groupId ? data.groups.find(candidate => candidate.id === behavior.groupId) : undefined;
  const ids = new Set([...behavior.territoryIds, ...(group?.territoryIds ?? [])]);
  return data.territories.filter(territory => ids.has(territory.id));
}

export function chooseNextAnimalState(behavior: EditorAnimalBehavior, random: () => number): AnimalRuntimeStateId {
  const activity = behavior.activity / 100;
  const weighted: { state: AnimalRuntimeStateId; weight: number }[] = [{ state: 'idle', weight: 45 - activity * 20 }];
  if (behavior.allowWalk) weighted.push({ state: 'walk', weight: 10 + activity * 65 });
  if (behavior.allowRest) weighted.push({ state: 'sit', weight: 12 + (1 - activity) * 20 });
  if (behavior.allowSleep) weighted.push({ state: 'sleep', weight: 5 + (1 - activity) * 28 });
  const total = weighted.reduce((sum, item) => sum + item.weight, 0); let cursor = random() * total;
  for (const item of weighted) { cursor -= item.weight; if (cursor <= 0) return item.state; }
  return 'idle';
}

export function animalReaction(behavior: EditorAnimalBehavior, distance: number, currentlyReacting: boolean, random: () => number): 'flee' | 'approach' | null {
  if (!behavior.autonomous || !behavior.reactToPlayer) return null;
  const limit = behavior.detectionRadius * (currentlyReacting ? 1.55 : 1);
  if (distance > limit) return null;
  const threatDistance = behavior.detectionRadius * (0.45 + behavior.fearfulness / 200);
  if (distance <= threatDistance && random() * 100 < behavior.fearfulness) return 'flee';
  if (distance > 120 && random() * 100 < behavior.curiosity * 0.55) return 'approach';
  return currentlyReacting ? (behavior.fearfulness >= behavior.curiosity ? 'flee' : 'approach') : null;
}

export function clampAnimalPoint(point: Point) {
  return {
    x: Math.max(worldConfig.x + 32, Math.min(worldConfig.maxX - 32, point.x)),
    y: Math.max(worldConfig.y + 32, Math.min(worldConfig.maxY - 32, point.y)),
  };
}

export function seededAnimalRandom(id: string) {
  let state = [...id].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
