import type { assetsConfig } from './assets.config';
import type { VegetationTypeAnimationConfig } from './vegetationAnimation.config';

export type VegetationTextureKey = keyof typeof assetsConfig.vegetation;
export type LegacyVegetationTypeId = 'deciduous' | 'spruce' | 'birch' | 'poplar' | 'shrub';
export type VegetationTypeId = LegacyVegetationTypeId | 'flowering-tree' | 'berry-shrub';

export type VegetationTypeConfig = {
  id: VegetationTypeId;
  name: string;
  texture: VegetationTextureKey;
  scale: number;
  anchor: { x: number; y: number };
  collision: { width: number; height: number; offsetX: number; offsetY: number };
  animation: VegetationTypeAnimationConfig;
};

export const vegetationTypesConfig: Record<VegetationTypeId, VegetationTypeConfig> = {
  deciduous: {
    id: 'deciduous', name: 'Лиственное дерево', texture: 'deciduous-tree', scale: 0.25,
    anchor: { x: 0.5, y: 0.96 }, collision: { width: 38, height: 30, offsetX: 0, offsetY: -15 },
    animation: { enabled: true, sheet: 'deciduous-wind', frameWidth: 743, frameHeight: 612, frameCount: 5, frameRate: 5, speedMultiplier: 1, renderScale: 2 },
  },
  spruce: {
    id: 'spruce', name: 'Ель', texture: 'spruce', scale: 0.22,
    anchor: { x: 0.5, y: 0.96 }, collision: { width: 32, height: 28, offsetX: 0, offsetY: -14 },
    animation: { enabled: true, sheet: 'spruce-wind', frameWidth: 588, frameHeight: 768, frameCount: 5, frameRate: 5, speedMultiplier: 0.88, renderScale: 2 },
  },
  birch: {
    id: 'birch', name: 'Берёза', texture: 'birch', scale: 0.23,
    anchor: { x: 0.5, y: 0.97 }, collision: { width: 28, height: 30, offsetX: 0, offsetY: -15 },
    animation: { enabled: true, sheet: 'birch-wind', frameWidth: 666, frameHeight: 674, frameCount: 5, frameRate: 5, speedMultiplier: 1.08, renderScale: 2 },
  },
  poplar: {
    id: 'poplar', name: 'Тополь', texture: 'poplar', scale: 0.24,
    anchor: { x: 0.5, y: 0.97 }, collision: { width: 28, height: 32, offsetX: 0, offsetY: -16 },
    animation: { enabled: true, sheet: 'poplar-wind', frameWidth: 578, frameHeight: 768, frameCount: 5, frameRate: 5, speedMultiplier: 0.94, renderScale: 2 },
  },
  shrub: {
    id: 'shrub', name: 'Куст', texture: 'shrub', scale: 0.1,
    anchor: { x: 0.5, y: 0.88 }, collision: { width: 48, height: 24, offsetX: 0, offsetY: -12 },
    animation: { enabled: true, sheet: 'shrub-wind', frameWidth: 818, frameHeight: 512, frameCount: 5, frameRate: 5, speedMultiplier: 1.14, renderScale: 2 },
  },
  'flowering-tree': {
    id: 'flowering-tree', name: 'Цветущее дерево', texture: 'flowering-tree', scale: 0.19,
    anchor: { x: 0.5, y: 0.97 }, collision: { width: 32, height: 28, offsetX: 0, offsetY: -14 },
    animation: { enabled: false, sheet: 'shrub-wind', frameWidth: 818, frameHeight: 512, frameCount: 5, frameRate: 5, speedMultiplier: 1, renderScale: 1 },
  },
  'berry-shrub': {
    id: 'berry-shrub', name: 'Ягодный куст', texture: 'berry-shrub', scale: 0.105,
    anchor: { x: 0.5, y: 0.92 }, collision: { width: 46, height: 24, offsetX: 0, offsetY: -12 },
    animation: { enabled: false, sheet: 'shrub-wind', frameWidth: 818, frameHeight: 512, frameCount: 5, frameRate: 5, speedMultiplier: 1, renderScale: 1 },
  },
};
