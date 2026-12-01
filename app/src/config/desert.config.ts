import type { CollisionRect } from './types';

export type DesertDecorConfig = {
  id: string;
  type: 'cactus' | 'rocks' | 'dry-grass';
  x: number;
  y: number;
  scale: number;
};

export const desertConfig = {
  id: 'golden-sands',
  name: { ru: 'Золотые пески', en: 'Golden Sands' },
  bounds: { x: -3072, y: 0, width: 3072, height: 4096 },
  core: { x: -3072, y: 0, width: 2580, height: 4096 },
  pathId: 'golden-sands-path',
  decor: [
    { id: 'desert-cactus-north', type: 'cactus', x: -1320, y: 820, scale: 0.17 },
    { id: 'desert-cactus-south', type: 'cactus', x: -1180, y: 3100, scale: 0.15 },
    { id: 'desert-cactus-fringe', type: 'cactus', x: -650, y: 1180, scale: 0.13 },
    { id: 'desert-rocks-west', type: 'rocks', x: -1510, y: 1760, scale: 1 },
    { id: 'desert-rocks-south', type: 'rocks', x: -720, y: 3300, scale: 0.82 },
    { id: 'desert-grass-north', type: 'dry-grass', x: -900, y: 520, scale: 1 },
    { id: 'desert-grass-mid', type: 'dry-grass', x: -1040, y: 2520, scale: 0.86 },
    { id: 'desert-cactus-far-north', type: 'cactus', x: -2630, y: 760, scale: 0.15 },
    { id: 'desert-cactus-far-south', type: 'cactus', x: -2440, y: 3260, scale: 0.18 },
    { id: 'desert-cactus-west-mid', type: 'cactus', x: -2140, y: 1510, scale: 0.12 },
    { id: 'desert-cactus-west-low', type: 'cactus', x: -1880, y: 2780, scale: 0.14 },
    { id: 'desert-rocks-far-west', type: 'rocks', x: -2780, y: 1680, scale: 1.08 },
    { id: 'desert-rocks-west-north', type: 'rocks', x: -2220, y: 480, scale: 0.72 },
    { id: 'desert-rocks-west-south', type: 'rocks', x: -2640, y: 3740, scale: 0.9 },
    { id: 'desert-rocks-central', type: 'rocks', x: -1810, y: 3480, scale: 0.66 },
    { id: 'desert-grass-far-north', type: 'dry-grass', x: -2860, y: 1160, scale: 0.78 },
    { id: 'desert-grass-west-one', type: 'dry-grass', x: -2380, y: 2240, scale: 1.08 },
    { id: 'desert-grass-west-two', type: 'dry-grass', x: -1960, y: 900, scale: 0.72 },
    { id: 'desert-grass-west-three', type: 'dry-grass', x: -1700, y: 2920, scale: 0.94 },
    { id: 'desert-grass-fringe-one', type: 'dry-grass', x: -420, y: 620, scale: 0.66 },
    { id: 'desert-grass-fringe-two', type: 'dry-grass', x: -260, y: 2720, scale: 0.72 },
    { id: 'desert-rocks-fringe-north', type: 'rocks', x: -360, y: 860, scale: 0.48 },
    { id: 'desert-rocks-fringe-mid', type: 'rocks', x: -590, y: 1670, scale: 0.56 },
    { id: 'desert-rocks-fringe-south', type: 'rocks', x: -430, y: 3480, scale: 0.52 },
    { id: 'desert-grass-fringe-north-two', type: 'dry-grass', x: -120, y: 1420, scale: 0.58 },
    { id: 'desert-grass-fringe-south-two', type: 'dry-grass', x: -650, y: 3150, scale: 0.62 },
  ] satisfies readonly DesertDecorConfig[],
} as const;

export function desertDecorCollision(item: DesertDecorConfig): CollisionRect | null {
  if (item.type === 'dry-grass') return null;
  const normalizedScale = item.type === 'cactus' ? item.scale / 0.17 : item.scale;
  const width = (item.type === 'cactus' ? 104 : 82) * normalizedScale;
  const height = (item.type === 'cactus' ? 52 : 42) * normalizedScale;
  return { x: item.x - width / 2, y: item.y - height, width, height };
}

export function buildDesertDecorCollisions() {
  return desertConfig.decor.map(desertDecorCollision).filter((rect): rect is CollisionRect => Boolean(rect));
}
