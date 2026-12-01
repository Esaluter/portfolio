import type { Point, WorldInteractionConfig } from '../../config';

export function interactionDistance(point: Point, interaction: WorldInteractionConfig) {
  return Math.hypot(point.x - interaction.x, point.y - interaction.y);
}

export function nearestWorldInteraction(point: Point, interactions: readonly WorldInteractionConfig[]) {
  return interactions
    .filter(interaction => interactionDistance(point, interaction) <= interaction.radius)
    .sort((a, b) => interactionDistance(point, a) - interactionDistance(point, b))[0] ?? null;
}
