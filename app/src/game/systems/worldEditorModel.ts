import { biomeTransitionPairs, biomeTransitionMaterials, worldConfig, worldEditorAsset, type BiomeTransitionMaterialId, type BiomeTransitionPairId, type CollisionRect, type Point, type WorldEditorAssetId, type WorldInteractionConfig } from '../../config';

export type EditorObject = {
  id: string; assetId: WorldEditorAssetId; x: number; y: number; scale: number; rotation: number;
  width?: number; height?: number;
};
export type EditorRoadMaterial = 'dirt' | 'gravel' | 'asphalt' | 'pavers' | 'snow' | 'jungle' | 'darkForest';
export type EditorRoad = { id: string; material: EditorRoadMaterial; width: number; points: Point[] };
export type EditorWaterKind = 'river' | 'lake';
export type EditorWater = { id: string; kind: EditorWaterKind; width: number; points: Point[] };
export type EditorBiomePair = BiomeTransitionPairId;
export type EditorBiomeStroke = {
  pair: EditorBiomePair; tool: 'paint' | 'erase'; size: number; softness: number; intensity: number; points: Point[];
  /** Missing means the one-way Sprint 024 renderer, preserving existing saved strokes. */
  blend?: 'bidirectional';
};
export type EditorBiomeTransitions = { strokes: EditorBiomeStroke[] };
export type EditorTerrainMaterial = BiomeTransitionMaterialId;
export type EditorTerrainStroke = {
  material: EditorTerrainMaterial; tool: 'paint' | 'erase'; size: number; softness: number; intensity: number; points: Point[];
};
export type EditorTerrainPaint = { strokes: EditorTerrainStroke[] };
export type EditorAnimalLifeMode = 'resident' | 'wanderer' | 'territorial';
export type EditorAnimalTerritory =
  | { id: string; name: string; shape: 'circle'; center: Point; radius: number }
  | { id: string; name: string; shape: 'polygon'; points: Point[] };
export type EditorAnimalGroup = { id: string; name: string; animalIds: string[]; territoryIds: string[] };
export type EditorAnimalBehavior = {
  animalId: string; name?: string; mode: EditorAnimalLifeMode; territoryIds: string[]; groupId?: string;
  walkSpeed: number; runSpeed: number; detectionRadius: number;
  fearfulness: number; curiosity: number; activity: number;
  allowWalk: boolean; allowRest: boolean; allowSleep: boolean; reactToPlayer: boolean; autonomous: boolean;
};
export type EditorAnimalData = {
  territories: EditorAnimalTerritory[]; groups: EditorAnimalGroup[]; behaviors: EditorAnimalBehavior[];
};
export type EditorLayout = {
  version: 1; objects: EditorObject[]; roads?: EditorRoad[]; waters?: EditorWater[];
  biomeTransitions?: EditorBiomeTransitions; terrainPaint?: EditorTerrainPaint; animalData?: EditorAnimalData;
};
export type EditorMode = 'select' | 'place' | 'animals' | 'roads' | 'water' | 'transitions';
export type EditorAnimalTool = 'select' | 'place' | 'territory-circle' | 'territory-polygon';
export type EditorSelectionKind = 'object' | 'road' | 'water' | 'territory' | 'group';
export type EditorUiState = {
  active: boolean; mode: EditorMode; assetId: WorldEditorAssetId; layout: EditorLayout;
  selectedId: string | null; selectedKind: EditorSelectionKind | null; selectedPointIndex: number | null;
  selectedValid: boolean; canUndo: boolean; canRedo: boolean;
  roadMaterial: EditorRoadMaterial; roadWidth: number; waterKind: EditorWaterKind; waterWidth: number;
  drawingPoints: Point[]; terrainMaterial: EditorTerrainMaterial; brushSize: number; brushSoftness: number;
  brushIntensity: number; brushEraser: boolean; transitionStrokeActive: boolean;
  animalTool: EditorAnimalTool;
};
export type EditorCommand =
  | { type: 'mode'; mode: EditorMode }
  | { type: 'asset'; assetId: WorldEditorAssetId }
  | { type: 'animal-tool'; tool: EditorAnimalTool }
  | { type: 'animal-behavior-patch'; patch: Partial<Omit<EditorAnimalBehavior, 'animalId'>> }
  | { type: 'animal-territory-toggle'; territoryId: string }
  | { type: 'animal-group'; groupId?: string }
  | { type: 'territory-select' | 'territory-delete'; id: string }
  | { type: 'territory-patch'; id: string; patch: { name?: string; radius?: number; center?: Point } }
  | { type: 'group-create' }
  | { type: 'group-select' | 'group-delete'; id: string }
  | { type: 'group-patch'; id: string; patch: { name?: string } }
  | { type: 'group-member-toggle'; id: string; animalId: string }
  | { type: 'group-territory-toggle'; id: string; territoryId: string }
  | { type: 'road-material'; material: EditorRoadMaterial }
  | { type: 'water-kind'; kind: EditorWaterKind }
  | { type: 'terrain-material'; material: EditorTerrainMaterial }
  | { type: 'brush-size' | 'brush-softness' | 'brush-intensity'; value: number }
  | { type: 'brush-eraser'; enabled: boolean }
  | { type: 'road-width' | 'water-width'; width: number }
  | { type: 'patch'; patch: Partial<Pick<EditorObject, 'x' | 'y' | 'scale' | 'rotation' | 'width' | 'height'>> }
  | { type: 'point-add' | 'point-delete' | 'draw-finish' | 'draw-cancel' }
  | { type: 'delete' | 'duplicate' | 'undo' | 'redo' | 'clear' | 'clear-world' | 'clear-terrain-paint' }
  | { type: 'import'; layout: EditorLayout };

export const isWorldEditorAvailable = (development = import.meta.env.DEV) => development;
export const emptyEditorLayout = (): EditorLayout => ({ version: 1, objects: [], roads: [], waters: [] });
export const editorRoads = (layout: EditorLayout) => layout.roads ?? [];
export const editorWaters = (layout: EditorLayout) => layout.waters ?? [];
export const editorBiomeStrokes = (layout: EditorLayout) => layout.biomeTransitions?.strokes ?? [];
export const editorTerrainStrokes = (layout: EditorLayout) => layout.terrainPaint?.strokes ?? [];
export const editorAnimalData = (layout: EditorLayout): EditorAnimalData => layout.animalData ?? { territories: [], groups: [], behaviors: [] };
export const isAnimalObject = (object: EditorObject) => worldEditorAsset(object.assetId)?.source.kind === 'animal';

export function editorScreenToWorld(screen: { x: number; y: number }, camera: { x: number; y: number; zoom: number; worldView: { x: number; y: number } }) {
  return { x: camera.worldView.x + (screen.x - camera.x) / camera.zoom, y: camera.worldView.y + (screen.y - camera.y) / camera.zoom };
}
export function editorDraggedPosition(point: Point, offset: Point) { return { x: point.x + offset.x, y: point.y + offset.y }; }
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const inWorld = (point: Point) => point.x >= worldConfig.x && point.y >= worldConfig.y && point.x <= worldConfig.maxX && point.y <= worldConfig.maxY;
const validPoint = (value: unknown): value is Point => Boolean(value && typeof value === 'object' && finite((value as Point).x) && finite((value as Point).y) && inWorld(value as Point));
const exactKeys = (value: object, allowed: readonly string[]) => Object.keys(value).every(key => allowed.includes(key));

function validateObjects(rawObjects: unknown, ids: Set<string>): EditorObject[] | null {
  if (!Array.isArray(rawObjects)) return null;
  const objects: EditorObject[] = [];
  for (const raw of rawObjects) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['id', 'assetId', 'x', 'y', 'scale', 'rotation', 'width', 'height'])) return null;
    const object = raw as Partial<EditorObject>;
    if (typeof object.id !== 'string' || !object.id || ids.has(object.id) || !worldEditorAsset(String(object.assetId))) return null;
    if (!finite(object.x) || !finite(object.y) || !finite(object.scale) || !finite(object.rotation) || !inWorld({ x: object.x, y: object.y })) return null;
    if (object.scale < 0.25 || object.scale > 3) return null;
    const asset = worldEditorAsset(String(object.assetId))!;
    const width = object.width ?? asset.defaultSize?.width;
    const height = object.height ?? asset.defaultSize?.height;
    if ((width !== undefined && (!finite(width) || width < 32 || width > worldConfig.width))
      || (height !== undefined && (!finite(height) || height < 32 || height > worldConfig.height))) return null;
    if (asset.source.kind === 'surface' && (!width || !height)) return null;
    ids.add(object.id);
    objects.push({ id: object.id, assetId: object.assetId as WorldEditorAssetId, x: object.x, y: object.y, scale: object.scale, rotation: object.rotation, ...(width ? { width } : {}), ...(height ? { height } : {}) });
  }
  return objects;
}

function validateRoads(rawRoads: unknown, ids: Set<string>): EditorRoad[] | null {
  if (rawRoads === undefined) return [];
  if (!Array.isArray(rawRoads)) return null;
  const materials: EditorRoadMaterial[] = ['dirt', 'gravel', 'asphalt', 'pavers', 'snow', 'jungle', 'darkForest'];
  const roads: EditorRoad[] = [];
  for (const raw of rawRoads) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['id', 'material', 'width', 'points'])) return null;
    const road = raw as Partial<EditorRoad>;
    if (typeof road.id !== 'string' || !road.id || ids.has(road.id) || !materials.includes(road.material as EditorRoadMaterial)) return null;
    if (!finite(road.width) || road.width < 16 || road.width > 512 || !Array.isArray(road.points) || road.points.length < 2 || !road.points.every(validPoint)) return null;
    ids.add(road.id);
    roads.push({ id: road.id, material: road.material as EditorRoadMaterial, width: road.width, points: road.points.map(point => ({ ...point })) });
  }
  return roads;
}

function validateWaters(rawWaters: unknown, ids: Set<string>): EditorWater[] | null {
  if (rawWaters === undefined) return [];
  if (!Array.isArray(rawWaters)) return null;
  const waters: EditorWater[] = [];
  for (const raw of rawWaters) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['id', 'kind', 'width', 'points'])) return null;
    const water = raw as Partial<EditorWater>;
    const minimum = water.kind === 'lake' ? 3 : 2;
    if (typeof water.id !== 'string' || !water.id || ids.has(water.id) || !['river', 'lake'].includes(String(water.kind))) return null;
    if (!finite(water.width) || water.width < 24 || water.width > 768 || !Array.isArray(water.points) || water.points.length < minimum || !water.points.every(validPoint)) return null;
    ids.add(water.id);
    waters.push({ id: water.id, kind: water.kind as EditorWaterKind, width: water.width, points: water.points.map(point => ({ ...point })) });
  }
  return waters;
}

function validateBiomeTransitions(rawTransitions: unknown): EditorBiomeTransitions | null {
  if (!rawTransitions || typeof rawTransitions !== 'object' || !exactKeys(rawTransitions, ['strokes'])) return null;
  const rawStrokes = (rawTransitions as { strokes?: unknown }).strokes;
  if (!Array.isArray(rawStrokes)) return null;
  const strokes: EditorBiomeStroke[] = [];
  for (const raw of rawStrokes) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['pair', 'tool', 'size', 'softness', 'intensity', 'points', 'blend'])) return null;
    const stroke = raw as Partial<EditorBiomeStroke>;
    if (!biomeTransitionPairs.some(pair => pair.id === stroke.pair) || !['paint', 'erase'].includes(String(stroke.tool))
      || (stroke.blend !== undefined && stroke.blend !== 'bidirectional')) return null;
    if (!finite(stroke.size) || stroke.size < 32 || stroke.size > 1024
      || !finite(stroke.softness) || stroke.softness < 0 || stroke.softness > 1
      || !finite(stroke.intensity) || stroke.intensity <= 0 || stroke.intensity > 1
      || !Array.isArray(stroke.points) || stroke.points.length < 1 || !stroke.points.every(validPoint)) return null;
    strokes.push({
      pair: stroke.pair as EditorBiomePair, tool: stroke.tool as EditorBiomeStroke['tool'], size: stroke.size,
      softness: stroke.softness, intensity: stroke.intensity, points: stroke.points.map(point => ({ ...point })),
      ...(stroke.blend ? { blend: stroke.blend } : {}),
    });
  }
  return { strokes };
}

function validateTerrainPaint(rawPaint: unknown): EditorTerrainPaint | null {
  if (!rawPaint || typeof rawPaint !== 'object' || !exactKeys(rawPaint, ['strokes'])) return null;
  const rawStrokes = (rawPaint as { strokes?: unknown }).strokes;
  if (!Array.isArray(rawStrokes)) return null;
  const strokes: EditorTerrainStroke[] = [];
  for (const raw of rawStrokes) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['material', 'tool', 'size', 'softness', 'intensity', 'points'])) return null;
    const stroke = raw as Partial<EditorTerrainStroke>;
    if (!(String(stroke.material) in biomeTransitionMaterials) || !['paint', 'erase'].includes(String(stroke.tool))) return null;
    if (!finite(stroke.size) || stroke.size < 32 || stroke.size > 1024
      || !finite(stroke.softness) || stroke.softness < 0 || stroke.softness > 1
      || !finite(stroke.intensity) || stroke.intensity <= 0 || stroke.intensity > 1
      || !Array.isArray(stroke.points) || stroke.points.length < 1 || !stroke.points.every(validPoint)) return null;
    strokes.push({
      material: stroke.material as EditorTerrainMaterial, tool: stroke.tool as EditorTerrainStroke['tool'],
      size: stroke.size, softness: stroke.softness, intensity: stroke.intensity,
      points: stroke.points.map(point => ({ ...point })),
    });
  }
  return { strokes };
}

function validateAnimalData(rawData: unknown, objects: EditorObject[], ids: Set<string>): EditorAnimalData | null {
  if (!rawData || typeof rawData !== 'object' || !exactKeys(rawData, ['territories', 'groups', 'behaviors'])) return null;
  const data = rawData as Partial<EditorAnimalData>;
  if (!Array.isArray(data.territories) || !Array.isArray(data.groups) || !Array.isArray(data.behaviors)) return null;
  const territories: EditorAnimalTerritory[] = [];
  for (const raw of data.territories) {
    if (!raw || typeof raw !== 'object') return null;
    const territory = raw as Partial<EditorAnimalTerritory>;
    const allowed = territory.shape === 'circle' ? ['id', 'name', 'shape', 'center', 'radius'] : ['id', 'name', 'shape', 'points'];
    if (!exactKeys(raw, allowed) || typeof territory.id !== 'string' || !territory.id || ids.has(territory.id)
      || typeof territory.name !== 'string' || territory.name.length > 80 || !['circle', 'polygon'].includes(String(territory.shape))) return null;
    if (territory.shape === 'circle') {
      const circle = raw as Partial<Extract<EditorAnimalTerritory, { shape: 'circle' }>>;
      if (!validPoint(circle.center) || !finite(circle.radius) || circle.radius < 64 || circle.radius > 4096) return null;
      territories.push({ id: territory.id, name: territory.name, shape: 'circle', center: { ...circle.center }, radius: circle.radius });
    } else {
      const polygon = raw as Partial<Extract<EditorAnimalTerritory, { shape: 'polygon' }>>;
      if (!Array.isArray(polygon.points) || polygon.points.length < 3 || !polygon.points.every(validPoint)) return null;
      territories.push({ id: territory.id, name: territory.name, shape: 'polygon', points: polygon.points.map(point => ({ ...point })) });
    }
    ids.add(territory.id);
  }
  const animalIds = new Set(objects.filter(isAnimalObject).map(object => object.id));
  const territoryIds = new Set(territories.map(territory => territory.id));
  const groups: EditorAnimalGroup[] = [];
  for (const raw of data.groups) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['id', 'name', 'animalIds', 'territoryIds'])) return null;
    const group = raw as Partial<EditorAnimalGroup>;
    if (typeof group.id !== 'string' || !group.id || ids.has(group.id) || typeof group.name !== 'string' || group.name.length > 80
      || !Array.isArray(group.animalIds) || new Set(group.animalIds).size !== group.animalIds.length || !group.animalIds.every(id => animalIds.has(id))
      || !Array.isArray(group.territoryIds) || new Set(group.territoryIds).size !== group.territoryIds.length || !group.territoryIds.every(id => territoryIds.has(id))) return null;
    groups.push({ id: group.id, name: group.name, animalIds: [...group.animalIds], territoryIds: [...group.territoryIds] }); ids.add(group.id);
  }
  const groupIds = new Set(groups.map(group => group.id)); const behaviorIds = new Set<string>(); const behaviors: EditorAnimalBehavior[] = [];
  for (const raw of data.behaviors) {
    if (!raw || typeof raw !== 'object' || !exactKeys(raw, ['animalId', 'name', 'mode', 'territoryIds', 'groupId', 'walkSpeed', 'runSpeed', 'detectionRadius', 'fearfulness', 'curiosity', 'activity', 'allowWalk', 'allowRest', 'allowSleep', 'reactToPlayer', 'autonomous'])) return null;
    const behavior = raw as Partial<EditorAnimalBehavior>;
    if (typeof behavior.animalId !== 'string' || !animalIds.has(behavior.animalId) || behaviorIds.has(behavior.animalId)
      || (behavior.name !== undefined && (typeof behavior.name !== 'string' || behavior.name.length > 80))
      || !['resident', 'wanderer', 'territorial'].includes(String(behavior.mode))
      || !Array.isArray(behavior.territoryIds) || new Set(behavior.territoryIds).size !== behavior.territoryIds.length || !behavior.territoryIds.every(id => territoryIds.has(id))
      || (behavior.groupId !== undefined && (typeof behavior.groupId !== 'string' || !groupIds.has(behavior.groupId)))
      || !finite(behavior.walkSpeed) || behavior.walkSpeed < 20 || behavior.walkSpeed > 600
      || !finite(behavior.runSpeed) || behavior.runSpeed < behavior.walkSpeed || behavior.runSpeed > 900
      || !finite(behavior.detectionRadius) || behavior.detectionRadius < 64 || behavior.detectionRadius > 1600
      || !finite(behavior.fearfulness) || behavior.fearfulness < 0 || behavior.fearfulness > 100
      || !finite(behavior.curiosity) || behavior.curiosity < 0 || behavior.curiosity > 100
      || !finite(behavior.activity) || behavior.activity < 0 || behavior.activity > 100
      || !['allowWalk', 'allowRest', 'allowSleep', 'reactToPlayer', 'autonomous'].every(key => typeof (behavior as unknown as Record<string, unknown>)[key] === 'boolean')) return null;
    behaviors.push({
      animalId: behavior.animalId, ...(behavior.name ? { name: behavior.name } : {}), mode: behavior.mode as EditorAnimalLifeMode,
      territoryIds: [...behavior.territoryIds], ...(behavior.groupId ? { groupId: behavior.groupId } : {}),
      walkSpeed: behavior.walkSpeed, runSpeed: behavior.runSpeed, detectionRadius: behavior.detectionRadius,
      fearfulness: behavior.fearfulness, curiosity: behavior.curiosity, activity: behavior.activity,
      allowWalk: behavior.allowWalk!, allowRest: behavior.allowRest!, allowSleep: behavior.allowSleep!,
      reactToPlayer: behavior.reactToPlayer!, autonomous: behavior.autonomous!,
    }); behaviorIds.add(behavior.animalId);
  }
  return { territories, groups, behaviors };
}

export function validateEditorLayout(value: unknown): EditorLayout | null {
  if (!value || typeof value !== 'object' || !exactKeys(value, ['version', 'objects', 'roads', 'waters', 'biomeTransitions', 'terrainPaint', 'animalData'])) return null;
  const candidate = value as { version?: unknown; objects?: unknown; roads?: unknown; waters?: unknown; biomeTransitions?: unknown; terrainPaint?: unknown; animalData?: unknown };
  if (candidate.version !== 1) return null;
  const ids = new Set<string>();
  const objects = validateObjects(candidate.objects, ids);
  const roads = validateRoads(candidate.roads, ids);
  const waters = validateWaters(candidate.waters, ids);
  const biomeTransitions = candidate.biomeTransitions === undefined ? undefined : validateBiomeTransitions(candidate.biomeTransitions);
  const terrainPaint = candidate.terrainPaint === undefined ? undefined : validateTerrainPaint(candidate.terrainPaint);
  const animalData = candidate.animalData === undefined || !objects ? undefined : validateAnimalData(candidate.animalData, objects, ids);
  if (!objects || !roads || !waters || biomeTransitions === null || terrainPaint === null || animalData === null) return null;
  return {
    version: 1,
    objects,
    ...(Object.hasOwn(candidate, 'roads') ? { roads } : {}),
    ...(Object.hasOwn(candidate, 'waters') ? { waters } : {}),
    ...(Object.hasOwn(candidate, 'biomeTransitions') ? { biomeTransitions } : {}),
    ...(Object.hasOwn(candidate, 'terrainPaint') ? { terrainPaint } : {}),
    ...(Object.hasOwn(candidate, 'animalData') ? { animalData } : {}),
  };
}
export function parseEditorLayout(json: string): EditorLayout | null { try { return validateEditorLayout(JSON.parse(json)); } catch { return null; } }
export const serializeEditorLayout = (layout: EditorLayout) => `${JSON.stringify(layout, null, 2)}\n`;

export function nextEditorEntityId(layout: EditorLayout, prefix: 'object' | 'road' | 'water' | 'territory' | 'group') {
  const animals = editorAnimalData(layout);
  const all = [...layout.objects, ...editorRoads(layout), ...editorWaters(layout), ...animals.territories, ...animals.groups];
  const maximum = all.reduce((max, item) => {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(item.id);
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);
  return `${prefix}-${String(maximum + 1).padStart(3, '0')}`;
}
export function nextEditorObjectId(objects: readonly EditorObject[]) {
  return nextEditorEntityId({ version: 1, objects: [...objects] }, 'object');
}

export function editorObjectCollision(object: EditorObject): CollisionRect | null {
  const asset = worldEditorAsset(object.assetId);
  if (!asset?.collision) return null;
  return {
    x: object.x + asset.collision.offsetX * object.scale - asset.collision.width * object.scale / 2,
    y: object.y + asset.collision.offsetY * object.scale,
    width: asset.collision.width * object.scale, height: asset.collision.height * object.scale,
  };
}
export function editorObjectInteraction(object: EditorObject): WorldInteractionConfig | null {
  const interaction = worldEditorAsset(object.assetId)?.interaction;
  if (!interaction) return null;
  return { id: `editor-${object.id}`, x: object.x + interaction.offsetX * object.scale, y: object.y + interaction.offsetY * object.scale, radius: interaction.radius * object.scale, labelKey: interaction.labelKey, panel: interaction.panel };
}
export function firstEditorObject(layout: EditorLayout, assetId: string) { return layout.objects.find(object => object.assetId === assetId) ?? null; }
export function rectanglesOverlap(a: CollisionRect, b: CollisionRect) { return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y; }
export function editorPlacementValid(object: EditorObject, obstacles: readonly CollisionRect[]) {
  if (!inWorld(object)) return false;
  const collision = editorObjectCollision(object);
  return !collision || !obstacles.some(obstacle => rectanglesOverlap(collision, obstacle));
}

export class WorldEditorHistory {
  private past: EditorLayout[] = []; private future: EditorLayout[] = []; private current: EditorLayout;
  constructor(initial: EditorLayout = emptyEditorLayout()) { this.current = structuredClone(initial); }
  get layout() { return structuredClone(this.current); }
  get canUndo() { return this.past.length > 0; } get canRedo() { return this.future.length > 0; }
  commit(next: EditorLayout) { this.past.push(this.current); this.current = structuredClone(next); this.future = []; }
  replace(next: EditorLayout) { this.current = structuredClone(next); this.past = []; this.future = []; }
  undo() { const previous = this.past.pop(); if (!previous) return this.layout; this.future.push(this.current); this.current = previous; return this.layout; }
  redo() { const next = this.future.pop(); if (!next) return this.layout; this.past.push(this.current); this.current = next; return this.layout; }
}
