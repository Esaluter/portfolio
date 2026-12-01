import type { assetsConfig } from './assets.config';
import type { WorldInteractionConfig } from './types';

export type WorkshopConfig = {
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

/** The image, physical foundation and depth line share one ground-space anchor. */
export const workshopConfig: WorkshopConfig = {
  id: 'project-workshop',
  texture: 'workshop',
  x: 2600,
  y: 3100,
  scale: 0.42,
  origin: { x: 0.5, y: 0.96 },
  depthY: 3090,
  collision: { offsetX: -300, offsetY: -150, width: 600, height: 140 },
  interaction: {
    id: 'project-workshop-door',
    x: 2538,
    y: 3142,
    radius: 108,
    labelKey: 'interaction.workshop.enter',
    panel: 'laboratory',
  },
};
