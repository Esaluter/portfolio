import type { Point } from './types';

export type LakeConfig = {
  id: string;
  points: readonly Point[];
  flowDirection: Point;
  bank: {
    softEdge: number;
    wetEarth: number;
    softEdgeTint: number;
    wetEarthTint: number;
  };
};

/** Independent shoreline data; the river overlaps the northern inlet. */
export const lakeConfig: LakeConfig = {
  id: 'south-east-forest-lake',
  points: [
    { x: 3450, y: 2570 },
    { x: 3560, y: 2700 },
    { x: 3600, y: 2900 },
    { x: 3570, y: 3050 },
    { x: 3480, y: 3190 },
    { x: 3330, y: 3270 },
    { x: 3160, y: 3260 },
    { x: 3020, y: 3180 },
    { x: 2960, y: 3040 },
    { x: 2990, y: 2890 },
    { x: 3100, y: 2780 },
    { x: 3310, y: 2700 },
  ],
  flowDirection: { x: 0.34, y: 0.94 },
  bank: {
    softEdge: 26,
    wetEarth: 12,
    softEdgeTint: 0x718f55,
    wetEarthTint: 0xa1845f,
  },
};
