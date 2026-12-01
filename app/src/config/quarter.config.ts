import type { CollisionRect, Point } from './types';

export type QuarterDecorType = 'lamp' | 'bench' | 'flowerbed' | 'rock';

export type QuarterDecorConfig = {
  id: string;
  type: QuarterDecorType;
  x: number;
  y: number;
  scale: number;
  collision?: { offsetX: number; offsetY: number; width: number; height: number };
};

export const quarterConfig = {
  id: 'enotcorp-quarter',
  center: { x: 4330, y: 1500 },
  plaza: {
    seed: 20_261_301,
    points: [
      { x: 3970, y: 1260 }, { x: 4140, y: 1080 }, { x: 4440, y: 1060 },
      { x: 4650, y: 1190 }, { x: 4760, y: 1450 }, { x: 4670, y: 1710 },
      { x: 4490, y: 1900 }, { x: 4160, y: 1910 }, { x: 3930, y: 1740 },
      { x: 3840, y: 1490 },
    ] satisfies readonly Point[],
    fill: 0xc8a16b,
    edge: 0x8e7653,
    stoneLight: 0xe1c18b,
    stoneDark: 0xa8865e,
  },
  arcadePad: {
    points: [
      { x: 3740, y: 1110 }, { x: 3840, y: 990 }, { x: 4060, y: 980 },
      { x: 4180, y: 1100 }, { x: 4170, y: 1320 }, { x: 4060, y: 1420 },
      { x: 3830, y: 1390 }, { x: 3720, y: 1260 },
    ] satisfies readonly Point[],
  },
  warehousePad: {
    center: { x: 4580, y: 1770 },
    points: [
      { x: 4390, y: 1630 }, { x: 4690, y: 1620 }, { x: 4800, y: 1730 },
      { x: 4740, y: 1900 }, { x: 4470, y: 1930 }, { x: 4370, y: 1810 },
    ] satisfies readonly Point[],
  },
  decor: [
    { id: 'quarter-lamp-nw', type: 'lamp', x: 4180, y: 1360, scale: 1, collision: { offsetX: -9, offsetY: -8, width: 18, height: 16 } },
    { id: 'quarter-lamp-ne', type: 'lamp', x: 4480, y: 1360, scale: 1, collision: { offsetX: -9, offsetY: -8, width: 18, height: 16 } },
    { id: 'quarter-lamp-sw', type: 'lamp', x: 4180, y: 1640, scale: 1, collision: { offsetX: -9, offsetY: -8, width: 18, height: 16 } },
    { id: 'quarter-lamp-se', type: 'lamp', x: 4480, y: 1640, scale: 1, collision: { offsetX: -9, offsetY: -8, width: 18, height: 16 } },
    { id: 'quarter-bench-north', type: 'bench', x: 4330, y: 1260, scale: 1, collision: { offsetX: -48, offsetY: -11, width: 96, height: 22 } },
    { id: 'quarter-bench-south', type: 'bench', x: 4330, y: 1740, scale: 1, collision: { offsetX: -48, offsetY: -11, width: 96, height: 22 } },
    { id: 'quarter-flowers-west', type: 'flowerbed', x: 4040, y: 1490, scale: 1 },
    { id: 'quarter-flowers-east', type: 'flowerbed', x: 4620, y: 1490, scale: 1 },
    { id: 'quarter-rock-west', type: 'rock', x: 3880, y: 1580, scale: 0.9, collision: { offsetX: -22, offsetY: -10, width: 44, height: 20 } },
    { id: 'quarter-rock-east', type: 'rock', x: 4780, y: 1560, scale: 0.82, collision: { offsetX: -20, offsetY: -9, width: 40, height: 18 } },
  ] satisfies readonly QuarterDecorConfig[],
} as const;

export function quarterDecorCollision(config: QuarterDecorConfig): CollisionRect | null {
  if (!config.collision) return null;
  return {
    x: config.x + config.collision.offsetX * config.scale,
    y: config.y + config.collision.offsetY * config.scale,
    width: config.collision.width * config.scale,
    height: config.collision.height * config.scale,
  };
}

export function buildQuarterDecorCollisions(): CollisionRect[] {
  return quarterConfig.decor.map(quarterDecorCollision).filter((collision): collision is CollisionRect => Boolean(collision));
}
