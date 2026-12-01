import type { assetsConfig } from './assets.config';
import type { CollisionRect, PanelId, WorldInteractionConfig } from './types';

export type WorldLocationDecoration = {
  texture: keyof typeof assetsConfig.objects;
  offsetX: number;
  offsetY: number;
  scale: number;
  depthOffset: number;
};

export type WorldLocationConfig = {
  id: 'analytics' | 'cinema' | 'games' | 'github' | 'warehouse';
  titleKey: string;
  descriptionKey: string;
  texture: keyof typeof assetsConfig.objects;
  x: number;
  y: number;
  scale: number;
  origin: { x: number; y: number };
  depthY: number;
  collision: { offsetX: number; offsetY: number; width: number; height: number };
  interactionOffset: { x: number; y: number };
  interaction: WorldInteractionConfig;
  panel: Exclude<PanelId, null>;
  markerColor: string;
  decorations?: readonly WorldLocationDecoration[];
};

type WorldLocationDefinition = Omit<WorldLocationConfig, 'interaction'> & {
  interaction: Omit<WorldInteractionConfig, 'x' | 'y'>;
};

function defineWorldLocation(definition: WorldLocationDefinition): WorldLocationConfig {
  return {
    ...definition,
    interaction: {
      ...definition.interaction,
      x: definition.x + definition.interactionOffset.x,
      y: definition.y + definition.interactionOffset.y,
    },
  };
}

export const worldLocationsConfig: readonly WorldLocationConfig[] = [
  defineWorldLocation({
    id: 'analytics', titleKey: 'location.analytics.title', descriptionKey: 'location.analytics.desc',
    texture: 'analyticsPavilion', x: 3980, y: 1790, scale: 0.82, origin: { x: 0.5, y: 0.96 }, depthY: 1785,
    collision: { offsetX: -155, offsetY: -90, width: 310, height: 82 },
    interactionOffset: { x: 130, y: 80 },
    interaction: { id: 'world-analytics', radius: 118, labelKey: 'interaction.world.analytics', panel: 'analytics' },
    panel: 'analytics', markerColor: '#d59bff',
  }),
  defineWorldLocation({
    id: 'games', titleKey: 'location.games.title', descriptionKey: 'location.games.desc',
    texture: 'snakeArcade', x: 3970, y: 1210, scale: 0.56, origin: { x: 0.5, y: 0.96 }, depthY: 1205,
    collision: { offsetX: -175, offsetY: -60, width: 350, height: 56 },
    interactionOffset: { x: 0, y: 105 },
    interaction: { id: 'world-games', radius: 100, labelKey: 'interaction.world.games', panel: 'games' },
    panel: 'games', markerColor: '#f2bd65',
    decorations: [
      { texture: 'moneyButton', offsetX: -125, offsetY: 5, scale: 0.3, depthOffset: -4 },
      { texture: 'uselessBox', offsetX: 128, offsetY: 4, scale: 0.3, depthOffset: 4 },
    ],
  }),
  defineWorldLocation({
    id: 'cinema', titleKey: 'location.cinema.title', descriptionKey: 'location.cinema.desc',
    texture: 'cinemaPavilion', x: -150, y: 1120, scale: 1.1, origin: { x: 0.5, y: 0.96 }, depthY: 1115,
    collision: { offsetX: -200, offsetY: -105, width: 400, height: 95 },
    interactionOffset: { x: 0, y: 95 },
    interaction: { id: 'world-cinema', radius: 100, labelKey: 'interaction.world.cinema', panel: 'cinema' },
    panel: 'cinema', markerColor: '#ef8e83',
  }),
  defineWorldLocation({
    id: 'github', titleKey: 'location.github.title', descriptionKey: 'location.github.desc',
    texture: 'githubTerminal', x: 2800, y: 520, scale: 0.42, origin: { x: 0.5, y: 0.96 }, depthY: 515,
    collision: { offsetX: -70, offsetY: -45, width: 140, height: 42 },
    interactionOffset: { x: 0, y: 85 },
    interaction: { id: 'world-github', radius: 96, labelKey: 'interaction.world.github', panel: 'github' },
    panel: 'github', markerColor: '#9bc8ff',
  }),
  defineWorldLocation({
    id: 'warehouse', titleKey: 'location.warehouse.title', descriptionKey: 'location.warehouse.desc',
    texture: 'warehouseTerminal', x: 4450, y: 2500, scale: 0.9, origin: { x: 0.5, y: 0.96 }, depthY: 2495,
    collision: { offsetX: -162, offsetY: -103, width: 324, height: 94 },
    interactionOffset: { x: 0, y: 95 },
    interaction: { id: 'world-warehouse', radius: 112, labelKey: 'interaction.world.warehouse', panel: 'warehouse' },
    panel: 'warehouse', markerColor: '#f0c36e',
  }),
];

export function worldLocationCollision(config: WorldLocationConfig): CollisionRect {
  return {
    x: config.x + config.collision.offsetX,
    y: config.y + config.collision.offsetY,
    width: config.collision.width,
    height: config.collision.height,
  };
}

export const worldMapLandmarks = [
  { id: 'cottage', titleKey: 'location.cottage.title', descriptionKey: 'location.cottage.desc', x: 1500, y: 1250, panel: 'cottage' as const, markerColor: '#9ee6c9' },
  { id: 'workshop', titleKey: 'location.workshop.title', descriptionKey: 'location.workshop.desc', x: 2600, y: 3100, panel: 'laboratory' as const, markerColor: '#e9c77b' },
  ...worldLocationsConfig.map(location => ({
    id: location.id, titleKey: location.titleKey, descriptionKey: location.descriptionKey,
    x: location.x, y: location.y, panel: location.panel, markerColor: location.markerColor,
  })),
] as const;
