import type { Point } from './types';

export type WorldLocationPadConfig = {
  id: 'cinema-pad' | 'warehouse-pad' | 'github-pad';
  seed: number;
  points: readonly Point[];
};

/** Compact ground pads for the relocated Sprint 017.1 destinations. */
export const worldLocationPadsConfig: readonly WorldLocationPadConfig[] = [
  {
    id: 'cinema-pad', seed: 20_261_711,
    points: [
      { x: -480, y: 990 }, { x: -350, y: 920 }, { x: 120, y: 930 }, { x: 205, y: 1020 },
      { x: 195, y: 1220 }, { x: 110, y: 1320 }, { x: -420, y: 1310 }, { x: -510, y: 1200 },
    ],
  },
  {
    id: 'warehouse-pad', seed: 20_261_712,
    points: [
      { x: 4140, y: 2370 }, { x: 4250, y: 2300 }, { x: 4670, y: 2310 }, { x: 4770, y: 2410 },
      { x: 4750, y: 2630 }, { x: 4650, y: 2700 }, { x: 4230, y: 2690 }, { x: 4130, y: 2590 },
    ],
  },
  {
    id: 'github-pad', seed: 20_261_713,
    points: [
      { x: 2630, y: 430 }, { x: 2730, y: 380 }, { x: 2900, y: 390 }, { x: 2980, y: 470 },
      { x: 2960, y: 620 }, { x: 2890, y: 690 }, { x: 2690, y: 680 }, { x: 2620, y: 600 },
    ],
  },
];
