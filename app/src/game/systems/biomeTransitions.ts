import { worldConfig, type CollisionRect, type Point } from '../../config';
type BrushStrokeGeometry = { size: number; points: readonly Point[] };

export const BIOME_TRANSITION_CHUNK_SIZE = 512;

export function transitionChunkInView(key: string, view: CollisionRect) {
  const [column, row] = key.split(':').map(Number);
  const x = worldConfig.x + column * BIOME_TRANSITION_CHUNK_SIZE;
  const y = worldConfig.y + row * BIOME_TRANSITION_CHUNK_SIZE;
  return x <= view.x + view.width && x + BIOME_TRANSITION_CHUNK_SIZE >= view.x
    && y <= view.y + view.height && y + BIOME_TRANSITION_CHUNK_SIZE >= view.y;
}

export function brushFalloffAlpha(distance: number, size: number, softness: number, intensity: number) {
  const radius = size / 2;
  if (distance >= radius) return 0;
  const innerRadius = radius * Math.min(0.98, Math.max(0, 1 - softness));
  if (distance <= innerRadius) return Math.min(1, Math.max(0, intensity));
  const falloff = (radius - distance) / Math.max(Number.EPSILON, radius - innerRadius);
  return Math.min(1, Math.max(0, intensity * falloff));
}

export function clampTransitionPoint(point: Point): Point {
  return {
    x: Math.min(worldConfig.maxX, Math.max(worldConfig.x, point.x)),
    y: Math.min(worldConfig.maxY, Math.max(worldConfig.y, point.y)),
  };
}

/** Adds evenly spaced samples so a fast pointer movement cannot leave holes in a stroke. */
export function interpolateTransitionPoints(points: readonly Point[], size: number): Point[] {
  if (!points.length) return [];
  const spacing = Math.max(2, size * 0.18);
  const result = [{ ...points[0] }];
  for (let index = 1; index < points.length; index += 1) {
    const before = points[index - 1]; const point = points[index];
    const distance = Math.hypot(point.x - before.x, point.y - before.y);
    const steps = Math.max(1, Math.ceil(distance / spacing));
    for (let step = 1; step <= steps; step += 1) result.push({
      x: before.x + (point.x - before.x) * step / steps,
      y: before.y + (point.y - before.y) * step / steps,
    });
  }
  return result;
}

export function transitionStrokeChunkKeys(stroke: BrushStrokeGeometry, chunkSize = BIOME_TRANSITION_CHUNK_SIZE): string[] {
  const radius = stroke.size / 2;
  const minX = Math.max(worldConfig.x, Math.min(...stroke.points.map(point => point.x)) - radius);
  const maxX = Math.min(worldConfig.maxX, Math.max(...stroke.points.map(point => point.x)) + radius);
  const minY = Math.max(worldConfig.y, Math.min(...stroke.points.map(point => point.y)) - radius);
  const maxY = Math.min(worldConfig.maxY, Math.max(...stroke.points.map(point => point.y)) + radius);
  const keys: string[] = [];
  const startX = Math.floor((minX - worldConfig.x) / chunkSize);
  const endX = Math.floor((Math.max(minX, maxX - 0.001) - worldConfig.x) / chunkSize);
  const startY = Math.floor((minY - worldConfig.y) / chunkSize);
  const endY = Math.floor((Math.max(minY, maxY - 0.001) - worldConfig.y) / chunkSize);
  for (let y = startY; y <= endY; y += 1) for (let x = startX; x <= endX; x += 1) keys.push(`${x}:${y}`);
  return keys;
}

export function strokeIntersectsChunk(stroke: BrushStrokeGeometry, chunkX: number, chunkY: number, chunkSize = BIOME_TRANSITION_CHUNK_SIZE) {
  const radius = stroke.size / 2;
  return stroke.points.some(point => point.x + radius >= chunkX && point.x - radius <= chunkX + chunkSize
    && point.y + radius >= chunkY && point.y - radius <= chunkY + chunkSize)
    || stroke.points.slice(1).some((point, index) => {
      const before = stroke.points[index];
      return Math.max(before.x, point.x) + radius >= chunkX && Math.min(before.x, point.x) - radius <= chunkX + chunkSize
        && Math.max(before.y, point.y) + radius >= chunkY && Math.min(before.y, point.y) - radius <= chunkY + chunkSize;
    });
}
