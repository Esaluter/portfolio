import type { Point, RiverConfig } from '../../config';

export type RiverSample = Point & { radius: number; progress: number };
export type RiverFlowSection = {
  samples: readonly RiverSample[];
  direction: Point;
};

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

function normalAt(samples: readonly RiverSample[], index: number) {
  const previous = samples[Math.max(0, index - 1)];
  const next = samples[Math.min(samples.length - 1, index + 1)];
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: -dy / length, y: dx / length };
}

export function sampleRiver(config: RiverConfig, samplesPerSegment = 22): RiverSample[] {
  if (config.points.length < 2) return [];
  const samples: RiverSample[] = [];
  const segments = config.points.length - 1;
  const phaseA = seedPhase(config.seed, 0x715517);
  const phaseB = seedPhase(config.seed, 0x4f1bbcdc);
  for (let segment = 0; segment < segments; segment += 1) {
    const p0 = config.points[Math.max(0, segment - 1)];
    const p1 = config.points[segment];
    const p2 = config.points[segment + 1];
    const p3 = config.points[Math.min(config.points.length - 1, segment + 2)];
    for (let step = 0; step < samplesPerSegment; step += 1) {
      const t = step / samplesPerSegment;
      const progress = (segment + t) / segments;
      const point = catmullRom(p0, p1, p2, p3, t);
      const variation = Math.sin(progress * Math.PI * 4 + phaseA) * 0.68
        + Math.sin(progress * Math.PI * 11 + phaseB) * 0.32;
      samples.push({
        ...point,
        progress,
        radius: config.width * 0.5 * (1 + variation * config.widthVariation),
      });
    }
  }
  const end = config.points.at(-1)!;
  samples.push({ ...end, progress: 1, radius: config.width * 0.5 });
  return samples;
}

export function buildRiverOutline(samples: readonly RiverSample[], expansion = 0, taperEnd = false): Point[] {
  if (samples.length < 2) return [];
  const left: Point[] = [];
  const right: Point[] = [];
  samples.forEach((sample, index) => {
    const normal = normalAt(samples, index);
    const endFactor = taperEnd ? Math.min(1, Math.max(0, (1 - sample.progress) / 0.16)) : 1;
    const radius = sample.radius + expansion * endFactor;
    left.push({ x: sample.x + normal.x * radius, y: sample.y + normal.y * radius });
    right.push({ x: sample.x - normal.x * radius, y: sample.y - normal.y * radius });
  });
  return [...left, ...right.reverse()];
}

export function riverBounds(samples: readonly RiverSample[], expansion = 0) {
  const xs = samples.flatMap(sample => [sample.x - sample.radius - expansion, sample.x + sample.radius + expansion]);
  const ys = samples.flatMap(sample => [sample.y - sample.radius - expansion, sample.y + sample.radius + expansion]);
  const x = Math.floor(Math.min(...xs));
  const y = Math.floor(Math.min(...ys));
  return {
    x,
    y,
    width: Math.ceil(Math.max(...xs)) - x,
    height: Math.ceil(Math.max(...ys)) - y,
  };
}

export function riverFlowSections(samples: readonly RiverSample[], count: number): RiverFlowSection[] {
  if (samples.length < 2 || count < 1) return [];
  const sections: RiverFlowSection[] = [];
  for (let index = 0; index < count; index += 1) {
    const start = Math.floor(index * (samples.length - 1) / count);
    const end = Math.ceil((index + 1) * (samples.length - 1) / count);
    const sectionSamples = samples.slice(start, end + 1);
    const first = sectionSamples[0];
    const last = sectionSamples.at(-1)!;
    const length = Math.hypot(last.x - first.x, last.y - first.y) || 1;
    sections.push({
      samples: sectionSamples,
      direction: { x: (last.x - first.x) / length, y: (last.y - first.y) / length },
    });
  }
  return sections;
}

export function distanceFromRiver(point: Point, samples: readonly RiverSample[]) {
  return Math.min(...samples.map(sample => Math.hypot(point.x - sample.x, point.y - sample.y) - sample.radius));
}
