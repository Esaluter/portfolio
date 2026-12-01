import type { assetsConfig } from './assets.config';

export type GroundTextureKey = keyof typeof assetsConfig.ground;
export type GroundSurfaceId = 'grass' | 'forest-meadow' | 'dry-grass' | 'rocky-soil' | 'desert-sand' | 'snow' | 'jungle' | 'dark-forest';

export type GroundSurfaceVariant = {
  texture: GroundTextureKey;
  weight: number;
  overlayAlpha: number;
};

export type GroundSurfaceConfig = {
  id: GroundSurfaceId;
  tileSize: number;
  sourceTileSize: number;
  atlasColumns: number;
  baseTexture: GroundTextureKey;
  tint: number;
  variants: readonly GroundSurfaceVariant[];
  randomFlip?: boolean;
  renderMode?: 'tiles' | 'tile-sprite';
  tileScale?: number;
};

/** Swap texture paths or variants here without changing scene or movement code. */
export const surfaceTypesConfig: Record<GroundSurfaceId, GroundSurfaceConfig> = {
  grass: {
    id: 'grass',
    tileSize: 512,
    sourceTileSize: 627,
    atlasColumns: 2,
    baseTexture: 'grass-meadow-v2',
    tint: 0xb9ceae,
    variants: [
      { texture: 'grass-meadow', weight: 6, overlayAlpha: 0 },
      { texture: 'grass-fern', weight: 3, overlayAlpha: 0.07 },
      { texture: 'grass-warm', weight: 1, overlayAlpha: 0.04 },
    ],
  },
  'forest-meadow': {
    id: 'forest-meadow',
    tileSize: 512,
    sourceTileSize: 627,
    atlasColumns: 2,
    baseTexture: 'grass-meadow',
    tint: 0xc3d2ac,
    variants: [
      { texture: 'grass-meadow', weight: 7, overlayAlpha: 0 },
      { texture: 'grass-warm', weight: 2, overlayAlpha: 0.02 },
      { texture: 'grass-fern', weight: 1, overlayAlpha: 0.015 },
    ],
  },
  'dry-grass': {
    id: 'dry-grass',
    tileSize: 512,
    sourceTileSize: 627,
    atlasColumns: 2,
    baseTexture: 'grass-warm',
    tint: 0xd7c791,
    variants: [
      { texture: 'grass-warm', weight: 1, overlayAlpha: 0 },
    ],
  },
  'rocky-soil': {
    id: 'rocky-soil',
    tileSize: 512,
    sourceTileSize: 627,
    atlasColumns: 2,
    baseTexture: 'desert-ground-seamless',
    tint: 0xd1ad78,
    variants: [
      { texture: 'desert-ground-seamless', weight: 1, overlayAlpha: 0 },
    ],
  },
  'desert-sand': {
    id: 'desert-sand',
    tileSize: 512,
    sourceTileSize: 627,
    atlasColumns: 2,
    baseTexture: 'desert-ground-seamless',
    tint: 0xffffff,
    variants: [
      { texture: 'desert-ground-seamless', weight: 1, overlayAlpha: 0 },
    ],
  },
  snow: {
    id: 'snow',
    tileSize: 1536,
    sourceTileSize: 1536,
    atlasColumns: 1,
    baseTexture: 'snow-ground',
    tint: 0xffffff,
    variants: [
      { texture: 'snow-ground', weight: 1, overlayAlpha: 0 },
    ],
    renderMode: 'tile-sprite',
    tileScale: 1.25,
  },
  jungle: {
    id: 'jungle',
    tileSize: 1254,
    sourceTileSize: 1254,
    atlasColumns: 1,
    baseTexture: 'jungle-ground',
    tint: 0xffffff,
    variants: [{ texture: 'jungle-ground', weight: 1, overlayAlpha: 0 }],
    renderMode: 'tile-sprite',
  },
  'dark-forest': {
    id: 'dark-forest',
    tileSize: 1254,
    sourceTileSize: 1254,
    atlasColumns: 1,
    baseTexture: 'dark-forest-ground',
    tint: 0xffffff,
    variants: [{ texture: 'dark-forest-ground', weight: 1, overlayAlpha: 0 }],
    renderMode: 'tile-sprite',
  },
};
