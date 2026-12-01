import type { assetsConfig } from './assets.config';
import type { Point } from './types';

export type PathTextureKey = keyof typeof assetsConfig.paths;
export type PathSurfaceId = 'packed-earth' | 'quarter-stone' | 'desert-sand';

export type PathSurfaceConfig = {
  id: PathSurfaceId;
  texture: PathTextureKey;
  tint: number;
  edgeTint: number;
};

export type PathConfig = {
  id: string;
  surface: PathSurfaceId;
  points: readonly Point[];
  width: number;
  widthVariation: number;
  seed: number;
};

export const pathSurfaceTypesConfig: Record<PathSurfaceId, PathSurfaceConfig> = {
  'packed-earth': {
    id: 'packed-earth',
    texture: 'packed-earth',
    tint: 0xe2bb7e,
    edgeTint: 0xa8b176,
  },
  'quarter-stone': {
    id: 'quarter-stone',
    texture: 'packed-earth',
    tint: 0xd5b783,
    edgeTint: 0x9b8765,
  },
  'desert-sand': {
    id: 'desert-sand',
    texture: 'desert-sand',
    tint: 0xffd27b,
    edgeTint: 0xbc843e,
  },
};

export const pathsConfig = [
  {
    id: 'central-forest-path',
    surface: 'packed-earth',
    width: 88,
    widthVariation: 0.1,
    seed: 20_261_103,
    points: [
      { x: 2050, y: 512 },
      { x: 1880, y: 770 },
      { x: 2130, y: 1040 },
      { x: 1990, y: 1320 },
      { x: 1830, y: 1536 },
      { x: 2180, y: 1690 },
      { x: 2270, y: 1900 },
      { x: 2050, y: 2050 },
      { x: 1770, y: 2220 },
      { x: 1850, y: 2450 },
      { x: 2200, y: 2560 },
      { x: 2370, y: 2820 },
      { x: 2180, y: 3150 },
      { x: 2320, y: 3584 },
    ],
  },
  {
    id: 'forest-cross-path',
    surface: 'packed-earth',
    width: 86,
    widthVariation: 0.09,
    seed: 20_261_106,
    points: [
      { x: 512, y: 2050 },
      { x: 820, y: 2200 },
      { x: 1180, y: 1990 },
      { x: 1510, y: 1900 },
      { x: 1760, y: 1930 },
      { x: 2050, y: 2050 },
      { x: 2310, y: 2110 },
      { x: 2580, y: 2040 },
      { x: 2900, y: 2190 },
      { x: 3240, y: 1960 },
      { x: 3584, y: 2070 },
    ],
  },
  {
    id: 'cottage-path',
    surface: 'packed-earth',
    width: 80,
    widthVariation: 0.08,
    seed: 20_261_109,
    points: [
      { x: 1990, y: 1320 },
      { x: 1940, y: 1265 },
      { x: 1850, y: 1245 },
      { x: 1740, y: 1260 },
      { x: 1645, y: 1275 },
      { x: 1585, y: 1288 },
    ],
  },
  {
    id: 'workshop-path',
    surface: 'packed-earth',
    width: 82,
    widthVariation: 0.09,
    seed: 20_261_110,
    points: [
      { x: 2180, y: 3150 },
      { x: 2250, y: 3190 },
      { x: 2340, y: 3200 },
      { x: 2430, y: 3175 },
      { x: 2538, y: 3142 },
    ],
  },
  {
    id: 'meadow-bridge-path',
    surface: 'packed-earth',
    width: 82,
    widthVariation: 0.08,
    seed: 20_261_111,
    points: [
      { x: 1990, y: 1320 }, { x: 2320, y: 1370 }, { x: 2710, y: 1360 },
      { x: 3040, y: 1420 }, { x: 3270, y: 1480 }, { x: 3435, y: 1510 },
      { x: 3610, y: 1515 }, { x: 3890, y: 1450 }, { x: 4180, y: 1320 },
    ],
  },
  {
    id: 'meadow-spine-path',
    surface: 'quarter-stone',
    width: 68,
    widthVariation: 0.1,
    seed: 20_261_112,
    points: [
      { x: 4180, y: 1320 }, { x: 4310, y: 1410 }, { x: 4460, y: 1420 },
      { x: 4610, y: 1400 },
    ],
  },
  {
    id: 'meadow-south-path',
    surface: 'quarter-stone',
    width: 68,
    widthVariation: 0.1,
    seed: 20_261_113,
    points: [
      { x: 4310, y: 1490 }, { x: 4260, y: 1630 }, { x: 4200, y: 1760 },
      { x: 4110, y: 1870 },
    ],
  },
  {
    id: 'games-clearing-path',
    surface: 'quarter-stone',
    width: 64,
    widthVariation: 0.08,
    seed: 20_261_114,
    points: [
      { x: 4180, y: 1320 }, { x: 4120, y: 1340 }, { x: 4070, y: 1360 },
    ],
  },
  {
    id: 'quarter-warehouse-path',
    surface: 'quarter-stone',
    width: 64,
    widthVariation: 0.08,
    seed: 20_261_301,
    points: [
      { x: 4330, y: 1500 }, { x: 4440, y: 1580 }, { x: 4580, y: 1640 },
    ],
  },
  {
    id: 'golden-sands-path',
    surface: 'desert-sand',
    width: 92,
    widthVariation: 0.12,
    seed: 20_261_504,
    points: [
      { x: 512, y: 2050 }, { x: 280, y: 2080 }, { x: 40, y: 2040 },
      { x: -240, y: 1980 }, { x: -520, y: 2080 }, { x: -820, y: 2150 },
      { x: -1080, y: 2020 }, { x: -1360, y: 2110 }, { x: -1650, y: 2050 },
      { x: -1940, y: 2160 }, { x: -2260, y: 2070 }, { x: -2570, y: 2180 },
      { x: -2800, y: 2100 },
    ],
  },
] satisfies readonly PathConfig[];
