import type { assetsConfig } from './assets.config';

export type VegetationAnimationConfig = {
  enabled: boolean;
  seed: number;
  cycle: readonly number[];
  speedVariation: number;
};

export type VegetationTypeAnimationConfig = {
  enabled: boolean;
  sheet: keyof typeof assetsConfig.vegetationAnimations;
  frameWidth: number;
  frameHeight: number;
  frameCount: 5;
  frameRate: number;
  speedMultiplier: number;
  renderScale: number;
};

export const vegetationAnimationConfig: VegetationAnimationConfig = {
  enabled: true,
  seed: 50_005,
  cycle: [0, 1, 2, 1, 0, 3, 4, 3],
  speedVariation: 0.12,
};
