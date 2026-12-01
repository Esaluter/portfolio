import {
  animalTypesConfig, assetsConfig, biomeTransitionMaterials, biomeTransitionPair, cameraConfig, groundMapConfig,
  playerConfig, surfaceTypesConfig, vegetationTypesConfig, worldConfig, worldEditorAsset, worldEditorCatalog,
  type AnimalTypeConfig, type CollisionRect, type EditorAssetConfig, type GroundTextureKey, type Point,
} from '../../config';
import { editorBiomeStrokes, editorRoads, editorTerrainStrokes, editorWaters, type EditorLayout, type EditorObject } from './worldEditorModel';
import { minimumCoverZoom } from './worldGeometry';

export type WorldTexture = { key: string; url: string; frames?: { frameWidth: number; frameHeight: number; endFrame?: number } };
type Candidate = WorldTexture & { distance: number; group: number };
declare const __WORLD_ASSET_BYTES__: Record<string, number>;
export const assetPath = (url: string) => url.split('?')[0].replace(/^.*?(?=assets\/)/, '');
export const CRITICAL_TEXTURE_BYTES = 2_500_000;
const START_MARGIN = 160;
export const PREFETCH_MARGIN = 640;
const locomotion = ['raccoon-idle', 'raccoon-run-left', 'raccoon-run-right'] as const;
const optimizedGround = new Set<GroundTextureKey>(['grass-meadow-v2', 'desert-ground-seamless', 'snow-ground', 'jungle-ground', 'dark-forest-ground']);
export const playerTextures = Object.entries(assetsConfig.spritesheets).map(([key, url]): WorldTexture => ({
  key, url, frames: { frameWidth: playerConfig.frame.width, frameHeight: playerConfig.frame.height },
}));
const groundTexture = (key: GroundTextureKey): WorldTexture => ({
  key, url: optimizedGround.has(key) ? assetsConfig.ground[key].replace(/\.png$/, '.webp') : assetsConfig.ground[key],
});
const roadTextures = Object.entries(assetsConfig.editorMaterials).map(([material, url]) => ({ key: `editor-material-${material}`, url }));
export const groundRegionTextures = (surfaceId: keyof typeof surfaceTypesConfig) => {
  const surface = surfaceTypesConfig[surfaceId];
  return [surface.baseTexture, ...surface.variants.filter(variant => variant.overlayAlpha > 0).map(variant => variant.texture)].map(groundTexture);
};

function texturesFor(asset: EditorAssetConfig): WorldTexture[] {
  const source = asset.source;
  if (source.kind === 'animal') {
    const animal: AnimalTypeConfig = animalTypesConfig[source.type];
    const sheets = new Map<string, WorldTexture>();
    for (const animation of Object.values(animal.animations)) {
      if (!animation) continue;
      const { texture, startFrame, frameCount } = animation;
      const endFrame = Math.max((startFrame ?? 0) + frameCount - 1, sheets.get(texture)?.frames?.endFrame ?? 0);
      sheets.set(texture, { key: texture, url: assetsConfig.animals[texture], frames: { frameWidth: animal.frame.width, frameHeight: animal.frame.height, endFrame } });
    }
    return [...sheets.values()];
  }
  if (source.kind === 'procedural' || source.kind === 'surface') return [];
  if (source.kind === 'vegetation') {
    const base = { key: source.key, url: assetsConfig.vegetation[source.key] };
    const animation = vegetationTypesConfig[source.type].animation;
    if (!animation.enabled) return [base];
    return [base, { key: animation.sheet, url: assetsConfig.vegetationAnimations[animation.sheet], frames: {
      frameWidth: animation.frameWidth, frameHeight: animation.frameHeight, endFrame: animation.frameCount - 1,
    } }];
  }
  if (source.kind === 'animated-object') return [{ key: source.key, url: assetsConfig.objects[source.key], frames: {
    frameWidth: source.frameWidth, frameHeight: source.frameHeight, endFrame: source.frameCount - 1,
  } }];
  return [{ key: source.key, url: source.kind === 'image' ? assetsConfig.images[source.key] : assetsConfig.objects[source.key] }];
}

const editorTextures = new Map(worldEditorCatalog.map(asset => [asset.id, texturesFor(asset)]));
const textureBundles = new Map([...editorTextures.values()].filter(items => items.length > 1)
  .flatMap(items => items.map(item => [item.key, items] as const)));
export const textureBytes = (texture: WorldTexture) => __WORLD_ASSET_BYTES__[assetPath(texture.url)] ?? Infinity;
export const texturesForObject = (object: EditorObject) => editorTextures.get(object.assetId) ?? [];
const unique = (items: WorldTexture[]) => [...new Map(items.map(item => [item.key, item])).values()];
export const catalogTextures = unique([...roadTextures, ...Object.keys(assetsConfig.ground).map(key => groundTexture(key as GroundTextureKey)), ...editorTextures.values()].flat());

export function worldViewAt(point: Point, width: number, height: number): CollisionRect {
  const zoom = Math.max(cameraConfig.zoom, minimumCoverZoom({ width, height }, worldConfig));
  const w = width / zoom, h = height / zoom;
  return {
    x: Math.max(worldConfig.x, Math.min(worldConfig.maxX - w, point.x - w / 2)),
    y: Math.max(worldConfig.y, Math.min(worldConfig.maxY - h, point.y - h / 2)),
    width: w, height: h,
  };
}

export const expandedView = (view: CollisionRect, margin: number): CollisionRect => ({
  x: view.x - margin, y: view.y - margin, width: view.width + 2 * margin, height: view.height + 2 * margin,
});
export const intersects = (a: CollisionRect, b: CollisionRect) =>
  a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
const regionBounds = (region: (typeof groundMapConfig.regions)[number]) =>
  region.clipPoints ? pointBounds(region.clipPoints, 0) : region;

export function pointBounds(points: readonly Point[], radius: number): CollisionRect {
  const x = Math.min(...points.map(point => point.x)) - radius;
  const y = Math.min(...points.map(point => point.y)) - radius;
  return { x, y, width: Math.max(...points.map(point => point.x)) + radius - x, height: Math.max(...points.map(point => point.y)) + radius - y };
}

export function lineInView(points: readonly Point[], radius: number, view: CollisionRect) {
  return points.slice(1).some((point, index) => intersects(view, pointBounds([points[index], point], radius)));
}

export function objectBounds(object: EditorObject): CollisionRect {
  const radius = Math.max(worldEditorAsset(object.assetId)?.hitRadius ?? 0, Math.hypot(object.width ?? 0, object.height ?? 0) / 2) * object.scale;
  return { x: object.x - radius, y: object.y - radius, width: radius * 2, height: radius * 2 };
}

export const materialTextureKey = (material: string) => `editor-material-${material}`;
export const strokeTextureKeys = (stroke: ReturnType<typeof editorBiomeStrokes>[number]): GroundTextureKey[] => {
  if (stroke.tool === 'erase') return [];
  const [first, second] = biomeTransitionPair(stroke.pair).materials;
  return (stroke.blend ? [first, second] : [second]).map(material => biomeTransitionMaterials[material].texture);
};

export function nearbyTextures(layout: EditorLayout, view: CollisionRect, margin: number, ground: boolean): WorldTexture[] {
  const area = expandedView(view, margin);
  const center = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  const candidates: Candidate[] = [];
  const add = (items: WorldTexture[], bounds: CollisionRect, group: number) => {
    if (!intersects(area, bounds)) return;
    const distance = Math.hypot(Math.max(bounds.x - center.x, center.x - bounds.x - bounds.width, 0),
      Math.max(bounds.y - center.y, center.y - bounds.y - bounds.height, 0));
    for (const item of items) candidates.push({ ...item, group: group + (intersects(view, bounds) ? 0 : 10), distance });
  };
  if (ground) for (const region of groundMapConfig.regions) {
    add(groundRegionTextures(region.surface), regionBounds(region), 0);
  }
  for (const road of editorRoads(layout)) {
    const radius = road.width / 2 + 32;
    if (lineInView(road.points, radius, area)) add(roadTextures.filter(item => item.key === materialTextureKey(road.material)), pointBounds(road.points, radius), 1);
  }
  for (const water of editorWaters(layout)) {
    const radius = water.width / 2 + 32;
    if (water.kind === 'lake' || lineInView(water.points, radius, area)) {
      add(roadTextures.filter(item => item.key === materialTextureKey('water')), pointBounds(water.points, radius), 1);
    }
  }
  for (const stroke of editorTerrainStrokes(layout)) if (stroke.tool !== 'erase') {
    add([groundTexture(biomeTransitionMaterials[stroke.material].texture)], pointBounds(stroke.points, stroke.size / 2), 2);
  }
  for (const stroke of editorBiomeStrokes(layout)) add(strokeTextureKeys(stroke).map(groundTexture), pointBounds(stroke.points, stroke.size / 2), 2);
  for (const object of layout.objects) add(texturesForObject(object), objectBounds(object), 3);
  const seen = new Set<string>();
  return candidates.sort((a, b) => a.group - b.group || a.distance - b.distance).filter(item => {
    if (seen.has(item.key)) return false;
    seen.add(item.key);
    return true;
  });
}

export function requiredStartupTextures(view: CollisionRect, ground: boolean): WorldTexture[] {
  const core = playerTextures.filter(item => locomotion.some(key => key === item.key));
  if (ground) {
    const center = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
    const region = groundMapConfig.regions.find(region => !region.clipPoints && intersects(region, { ...center, width: 0, height: 0 }));
    if (region) core.push(groundTexture(surfaceTypesConfig[region.surface].baseTexture));
  }
  return core;
}

export function startupTextures(layout: EditorLayout, view: CollisionRect, ground: boolean): WorldTexture[] {
  const core = requiredStartupTextures(view, ground);
  const queued = new Set(core.map(item => item.key));
  const area = expandedView(view, START_MARGIN);
  const localGround = new Set(groundMapConfig.regions.filter(region => intersects(area, regionBounds(region)))
    .flatMap(region => groundRegionTextures(region.surface).map(texture => texture.key)));
  let total = core.reduce((sum, item) => sum + textureBytes(item), 0);
  for (const item of nearbyTextures(layout, view, START_MARGIN, ground)) {
    if (queued.has(item.key)) continue;
    // A brush can borrow a material from a different biome. Its texture can
    // follow the base ground once the world has opened.
    if (Object.hasOwn(assetsConfig.ground, item.key) && !localGround.has(item.key)) continue;
    const bundle = (textureBundles.get(item.key) ?? [item]).filter(texture => !queued.has(texture.key));
    const size = bundle.reduce((sum, texture) => sum + textureBytes(texture), 0);
    if (total + size > CRITICAL_TEXTURE_BYTES) continue;
    core.push(...bundle);
    for (const texture of bundle) queued.add(texture.key);
    total += size;
  }
  return core;
}

// Mirrors Sprint 031.1 for the release size audit.
export function previousStartupTextures(layout: EditorLayout): WorldTexture[] {
  const materials = new Set([...editorRoads(layout).map(road => materialTextureKey(road.material)), ...(editorWaters(layout).length ? [materialTextureKey('water')] : [])]);
  return unique([...playerTextures, ...Object.entries(assetsConfig.ground).map(([key, url]) => ({ key, url })),
    ...roadTextures.filter(item => materials.has(item.key)), ...layout.objects.flatMap(texturesForObject)]);
}
