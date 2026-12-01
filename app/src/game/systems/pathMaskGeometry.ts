import type { Point } from '../../config';
import type { PathSample } from './pathGeometry';

function normalAt(samples: readonly PathSample[], index: number) {
  const previous = samples[Math.max(0, index - 1)];
  const next = samples[Math.min(samples.length - 1, index + 1)];
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: -dy / length, y: dx / length };
}

export function buildPathOutline(samples: readonly PathSample[], expansion = 0): Point[] {
  if (samples.length < 2) return [];
  const left: Point[] = [];
  const right: Point[] = [];
  samples.forEach((sample, index) => {
    const normal = normalAt(samples, index);
    const radius = sample.radius + expansion;
    left.push({ x: sample.x + normal.x * radius, y: sample.y + normal.y * radius });
    right.push({ x: sample.x - normal.x * radius, y: sample.y - normal.y * radius });
  });
  return [...left, ...right.reverse()];
}
