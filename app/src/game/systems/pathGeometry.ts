import type { PathConfig, Point } from '../../config';

export type PathSample = Point & { radius: number; progress: number };

function catmullRom(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function seedPhase(seed: number, salt: number) {
  let value = Math.imul(seed ^ salt, 0x45d9f3b);
  value ^= value >>> 16;
  return ((value >>> 0) / 4_294_967_296) * Math.PI * 2;
}

export function samplePath(config: PathConfig, samplesPerSegment = 22): PathSample[] {
  if (config.points.length < 2) return [];
  const samples: PathSample[] = [];
  const segments = config.points.length - 1;
  const phaseA = seedPhase(config.seed, 0x119de1f3);
  const phaseB = seedPhase(config.seed, 0x27d4eb2d);
  for (let segment = 0; segment < segments; segment += 1) {
    const p0 = config.points[Math.max(0, segment - 1)];
    const p1 = config.points[segment];
    const p2 = config.points[segment + 1];
    const p3 = config.points[Math.min(config.points.length - 1, segment + 2)];
    for (let step = 0; step < samplesPerSegment; step += 1) {
      const t = step / samplesPerSegment;
      const progress = (segment + t) / segments;
      const point = catmullRom(p0, p1, p2, p3, t);
      const variation = Math.sin(progress * Math.PI * 5 + phaseA) * 0.65 + Math.sin(progress * Math.PI * 13 + phaseB) * 0.35;
      samples.push({ ...point, progress, radius: config.width * 0.5 * (1 + variation * config.widthVariation) });
    }
  }
  const end = config.points.at(-1)!;
  samples.push({ ...end, progress: 1, radius: config.width * 0.5 });
  return samples;
}
