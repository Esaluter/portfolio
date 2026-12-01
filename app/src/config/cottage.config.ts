import type { assetsConfig } from './assets.config';
import type { WorldInteractionConfig } from './types';

export type CottageConfig = {
  id: string;
  texture: keyof typeof assetsConfig.images;
  x: number;
  y: number;
  scale: number;
  origin: { x: number; y: number };
  depthY: number;
  collision: { offsetX: number; offsetY: number; width: number; height: number };
  interaction: WorldInteractionConfig;
};

/** World coordinates use the cottage foundation as the visual/depth anchor. */
export const cottageConfig: CottageConfig = {
  id: 'raccoon-cottage',
  texture: 'cottage',
  x: 1500,
  y: 1250,
  scale: 0.42,
  origin: { x: 0.5, y: 0.96 },
  depthY: 1240,
  collision: { offsetX: -300, offsetY: -150, width: 600, height: 140 },
  interaction: {
    id: 'raccoon-cottage-door',
    x: 1585,
    y: 1288,
    radius: 105,
    labelKey: 'interaction.cottage.enter',
    panel: 'cottage',
  },
};
