import type { CollisionRect, LakeConfig, Point } from '../../config';

export function lakeBounds(points: readonly Point[], expansion = 0) {
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const x = Math.floor(Math.min(...xs) - expansion);
  const y = Math.floor(Math.min(...ys) - expansion);
  return {
    x,
    y,
    width: Math.ceil(Math.max(...xs) + expansion) - x,
    height: Math.ceil(Math.max(...ys) + expansion) - y,
  };
}

function catmullRom(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function smoothLakeOutline(points: readonly Point[], samplesPerSegment = 8) {
  return points.flatMap((point, index) => {
    const p0 = points[(index - 1 + points.length) % points.length];
    const p2 = points[(index + 1) % points.length];
    const p3 = points[(index + 2) % points.length];
    return Array.from({ length: samplesPerSegment }, (_, step) => catmullRom(p0, point, p2, p3, step / samplesPerSegment));
  });
}

export function expandLakeOutline(points: readonly Point[], expansion: number) {
  if (!expansion) return [...points];
  const center = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
  center.x /= points.length;
  center.y /= points.length;
  return points.map(point => {
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const length = Math.hypot(dx, dy) || 1;
    return { x: point.x + dx / length * expansion, y: point.y + dy / length * expansion };
  });
}

export function pointInLake(point: Point, config: LakeConfig) {
  let inside = false;
  const polygon = config.points;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index];
    const b = polygon[previous];
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function distanceToSegment(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared)) : 0;
  return Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t));
}

export function distanceFromLakeBoundary(point: Point, config: LakeConfig) {
  return Math.min(...config.points.map((a, index) => distanceToSegment(point, a, config.points[(index + 1) % config.points.length])));
}

function intersectionsAtY(points: readonly Point[], y: number) {
  const intersections: number[] = [];
  points.forEach((a, index) => {
    const b = points[(index + 1) % points.length];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      intersections.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
    }
  });
  return intersections.sort((a, b) => a - b);
}

/** Compact scanline AABBs shared by Arcade physics and A*. */
export function buildLakeCollisionRects(config: LakeConfig, bandHeight = 48): CollisionRect[] {
  const bounds = lakeBounds(config.points);
  const rects: CollisionRect[] = [];
  for (let y = bounds.y; y < bounds.y + bounds.height; y += bandHeight) {
    const bottom = Math.min(y + bandHeight, bounds.y + bounds.height);
    const scanlines = [y + 0.5, (y + bottom) / 2, bottom - 0.5]
      .flatMap(scanY => intersectionsAtY(config.points, scanY));
    if (scanlines.length < 2) continue;
    const x = Math.min(...scanlines);
    const right = Math.max(...scanlines);
    rects.push({ x, y, width: right - x, height: bottom - y });
  }
  return rects;
}
