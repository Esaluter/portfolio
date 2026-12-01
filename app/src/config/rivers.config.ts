import type { Point } from './types';

export type RiverBankConfig = {
  softEdge: number;
  wetEarth: number;
  softEdgeTint: number;
  wetEarthTint: number;
};

export type RiverConfig = {
  id: string;
  points: readonly Point[];
  width: number;
  widthVariation: number;
  seed: number;
  flowSections: number;
  roundStart?: boolean;
  roundEnd?: boolean;
  bank: RiverBankConfig;
};

/**
 * The forest river enters from the north, passes east of the existing cross-path
 * endpoint, and then returns south-west to meet the lake. Its final control point
 * lies inside the lake so the two independently configured water bodies overlap.
 */
export const riversConfig = [
  {
    id: 'north-east-forest-river',
    width: 132,
    widthVariation: 0.14,
    seed: 20_261_108,
    flowSections: 7,
    roundEnd: false,
    bank: {
      softEdge: 30,
      wetEarth: 16,
      softEdgeTint: 0x718f55,
      wetEarthTint: 0x826747,
    },
    points: [
      { x: 3400, y: 512 },
      { x: 3335, y: 730 },
      { x: 3430, y: 965 },
      { x: 3350, y: 1190 },
      { x: 3405, y: 1390 },
      { x: 3460, y: 1545 },
      { x: 3480, y: 1680 },
      { x: 3650, y: 1880 },
      { x: 3730, y: 2110 },
      { x: 3690, y: 2350 },
      { x: 3580, y: 2540 },
      { x: 3490, y: 2680 },
      { x: 3430, y: 2785 },
      { x: 3380, y: 2860 },
    ],
  },
] satisfies readonly RiverConfig[];
