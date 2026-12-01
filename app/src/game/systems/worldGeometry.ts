import type { Point } from '../../config';

export type WorldBounds = { x?: number; y?: number; width: number; height: number };
export type PlayerFootprint = { halfWidth: number; halfHeight: number };

export function worldCenter(bounds: WorldBounds): Point {
  return { x: (bounds.x ?? 0) + bounds.width / 2, y: (bounds.y ?? 0) + bounds.height / 2 };
}

export function clampToWorld(point: Point, bounds: WorldBounds, footprint: PlayerFootprint): Point {
  const minX = bounds.x ?? 0;
  const minY = bounds.y ?? 0;
  return {
    x: Math.min(minX + bounds.width - footprint.halfWidth, Math.max(minX + footprint.halfWidth, point.x)),
    y: Math.min(minY + bounds.height - footprint.halfHeight, Math.max(minY + footprint.halfHeight, point.y)),
  };
}

export function minimumCoverZoom(viewport: WorldBounds, world: WorldBounds): number {
  return Math.max(viewport.width / world.width, viewport.height / world.height);
}
