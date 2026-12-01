import type { CollisionRect, Point } from '../../config';
import type { EditorRoad, EditorRoadMaterial, EditorWater } from './worldEditorModel';

function catmullRom(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t; const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}
export function smoothOpenPoints(points: readonly Point[], samplesPerSegment = 12): Point[] {
  if (points.length < 2) return [...points];
  return points.slice(0, -1).flatMap((point, index) => {
    const p0 = points[Math.max(0, index - 1)]; const p2 = points[index + 1]; const p3 = points[Math.min(points.length - 1, index + 2)];
    return Array.from({ length: samplesPerSegment }, (_, step) => catmullRom(p0, point, p2, p3, step / samplesPerSegment));
  }).concat(points.at(-1)!);
}
export function smoothClosedPoints(points: readonly Point[], samplesPerSegment = 10): Point[] {
  if (points.length < 3) return [...points];
  return points.flatMap((point, index) => Array.from({ length: samplesPerSegment }, (_, step) => catmullRom(
    points[(index - 1 + points.length) % points.length], point, points[(index + 1) % points.length], points[(index + 2) % points.length], step / samplesPerSegment,
  )));
}
function segmentDistance(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x; const dy = b.y - a.y; const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0;
  return Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t));
}
export function distanceToLine(point: Point, points: readonly Point[], closed = false) {
  const segments = closed ? points.length : points.length - 1;
  return Math.min(...Array.from({ length: segments }, (_, index) => segmentDistance(point, points[index], points[(index + 1) % points.length])));
}
export function pointInEditorPolygon(point: Point, polygon: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]; const b = polygon[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export const roadStyle = (material: EditorRoadMaterial) => ({
  dirt: { fill: 0x8b6845, edge: 0x5f4935 },
  gravel: { fill: 0xb3a58d, edge: 0x7f7463 },
  asphalt: { fill: 0x4c504d, edge: 0x303431 },
  pavers: { fill: 0x8b7d6b, edge: 0x5f574d },
  snow: { fill: 0xaeb5b7, edge: 0xe5eef1 },
  jungle: { fill: 0x79502f, edge: 0x31542a },
  darkForest: { fill: 0x5c402d, edge: 0x20351f },
}[material]);

export function editorRiverCollisions(water: EditorWater, chunkSize = 10): CollisionRect[] {
  const points = smoothOpenPoints(water.points);
  const radius = water.width / 2; const rects: CollisionRect[] = [];
  for (let index = 0; index < points.length - 1; index += chunkSize) {
    const chunk = points.slice(index, Math.min(points.length, index + chunkSize + 1));
    const xs = chunk.map(point => point.x); const ys = chunk.map(point => point.y);
    rects.push({ x: Math.min(...xs) - radius, y: Math.min(...ys) - radius, width: Math.max(...xs) - Math.min(...xs) + radius * 2, height: Math.max(...ys) - Math.min(...ys) + radius * 2 });
  }
  return rects;
}
function intersectionsAtY(points: readonly Point[], y: number) {
  const xs: number[] = [];
  points.forEach((a, index) => {
    const b = points[(index + 1) % points.length];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
  });
  return xs.sort((a, b) => a - b);
}
export function editorLakeCollisions(water: EditorWater, bandHeight = 40): CollisionRect[] {
  const points = smoothClosedPoints(water.points); const ys = points.map(point => point.y);
  const minY = Math.floor(Math.min(...ys)); const maxY = Math.ceil(Math.max(...ys)); const rects: CollisionRect[] = [];
  for (let y = minY; y < maxY; y += bandHeight) {
    const bottom = Math.min(y + bandHeight, maxY);
    const scans = [y + 0.5, (y + bottom) / 2, bottom - 0.5].map(scanY => intersectionsAtY(points, scanY)).filter(xs => xs.length >= 2);
    if (!scans.length) continue;
    const left = Math.min(...scans.map(xs => xs[0])); const right = Math.max(...scans.map(xs => xs.at(-1)!));
    rects.push({ x: left, y, width: right - left, height: bottom - y });
  }
  return rects;
}
export function editorWaterCollisions(waters: readonly EditorWater[]) {
  return waters.flatMap(water => water.kind === 'lake' ? editorLakeCollisions(water) : editorRiverCollisions(water));
}
export type ViewBounds = { x: number; y: number; width: number; height: number };
export function visualBoundsVisible(bounds: ViewBounds, view: ViewBounds, margin = 320) {
  return bounds.x <= view.x + view.width + margin
    && bounds.x + bounds.width >= view.x - margin
    && bounds.y <= view.y + view.height + margin
    && bounds.y + bounds.height >= view.y - margin;
}
export function selectedRoadAt(point: Point, roads: readonly EditorRoad[]) {
  return [...roads].reverse().find(road => distanceToLine(point, smoothOpenPoints(road.points)) <= road.width / 2 + 14) ?? null;
}
export function selectedWaterAt(point: Point, waters: readonly EditorWater[]) {
  return [...waters].reverse().find(water => water.kind === 'lake'
    ? pointInEditorPolygon(point, smoothClosedPoints(water.points))
    : distanceToLine(point, smoothOpenPoints(water.points)) <= water.width / 2 + 14) ?? null;
}
