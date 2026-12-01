import type { assetsConfig } from './assets.config';

export type WaterTextureKey = keyof typeof assetsConfig.water;

export type WaterLayerConfig = {
  id: 'base' | 'flow' | 'highlights';
  texture: WaterTextureKey;
  alpha: number;
  speed: number;
  direction: { x: number; y: number };
};

export type WaterMaterialConfig = {
  id: string;
  tileSize: number;
  layers: readonly WaterLayerConfig[];
};

export const riverWaterConfig: WaterMaterialConfig = {
  id: 'forest-river-water',
  tileSize: 1024,
  layers: [
    { id: 'base', texture: 'river-water-base', alpha: 1, speed: 1.5, direction: { x: 0.82, y: 0.36 } },
    { id: 'flow', texture: 'river-water-flow', alpha: 0.38, speed: 28, direction: { x: 0.82, y: 0.36 } },
    { id: 'highlights', texture: 'river-water-highlights', alpha: 0.52, speed: 46, direction: { x: 0.76, y: 0.42 } },
  ],
};

/** The lake reuses the same three textures with deliberately calmer motion. */
export const lakeWaterConfig: WaterMaterialConfig = {
  id: 'forest-lake-water',
  tileSize: riverWaterConfig.tileSize,
  layers: riverWaterConfig.layers.map(layer => ({
    ...layer,
    speed: layer.speed * 0.28,
    alpha: layer.id === 'flow' ? 0.24 : layer.id === 'highlights' ? 0.38 : layer.alpha,
  })),
};

export const waterPreviewConfig = {
  world: { width: 1600, height: 1000 },
  surface: { x: 190, y: 190, width: 1220, height: 650 },
} as const;
