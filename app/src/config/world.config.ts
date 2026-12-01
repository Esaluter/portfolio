import type { NavigationConfig } from './types';

export const WORLD_LAYER_IDS = ['ground', 'groundDetails', 'objects', 'overhead', 'atmosphere'] as const;

export type WorldLayerId = (typeof WORLD_LAYER_IDS)[number];

export const foundationNavigationConfig: NavigationConfig = {
  cellSize: 32,
  padding: 4,
  agentRadius: 23,
  walkablePolygons: [[
    { x: -3071, y: -4095 },
    { x: 7167, y: -4095 },
    { x: 7167, y: 6143 },
    { x: -3071, y: 6143 },
  ]],
};

/** World-scale data. Surface definitions and map placement live in dedicated configs. */
export const worldConfig = {
  id: 'world-foundation',
  x: -3072,
  y: -4096,
  width: 10240,
  height: 10240,
  maxX: 7168,
  maxY: 6144,
  groundColor: 0x6f9b63,
  spawn: { x: 2050, y: 2050 },
  navigation: foundationNavigationConfig,
  layers: {
    ground: -10_000,
    groundDetails: -5_000,
    objects: 0,
    overhead: 10_000,
    atmosphere: 20_000,
  } satisfies Record<WorldLayerId, number>,
  biomes: [
    { id: 'golden-sands', name: { ru: 'Золотые пески', en: 'Golden Sands' }, x: -3072, y: 0, width: 3072, height: 4096 },
    { id: 'northern-snow', name: { ru: 'Северные снега', en: 'Northern Snowfields' }, x: -3072, y: -4096, width: 10240, height: 4096 },
    { id: 'green-region', name: { ru: 'Зелёный край', en: 'Green Region' }, x: -512, y: 0, width: 5632, height: 4096 },
    { id: 'dark-forest', name: { ru: 'Дремучий лес', en: 'Dark Forest' }, x: 5120, y: 0, width: 2048, height: 4096 },
    { id: 'southern-jungle', name: { ru: 'Южные джунгли', en: 'Southern Jungle' }, x: -3072, y: 4096, width: 10240, height: 2048 },
  ],
  objects: [],
  generation: null,
} as const;

/** Previous multi-scene world, retained for reference and later migration. */
export const legacyWorldConfig = {
  defaultScene: 'green-valley',
  defaultEntrance: 'home',
  fog: { color: 0xd8eee2, alpha: 0.08 },
  effects: { enabled: true, fireflies: 24, waterShimmer: 5, smokePuffs: 7, birds: 3, foliage: 12 },
  zones: [{ id: 'green-valley', biome: 'temperate-valley', preload: true }, { id: 'forest-trail', biome: 'enchanted-forest', preload: false }],
} as const;
