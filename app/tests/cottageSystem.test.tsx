import { describe, expect, it } from 'vitest';
import { cottageConfig, cottagePanelConfig, pathsConfig, playerConfig, riversConfig, worldConfig } from '../src/config';
import { cottageCollision } from '../src/game/systems/cottageGeometry';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { sampleRiver } from '../src/game/systems/riverGeometry';
import { interactionDistance, nearestWorldInteraction } from '../src/game/systems/worldInteractionGeometry';
import { panelStateReducer } from '../src/game/systems/panelState';
import { playerAnimationSpeed, playerMovementSpeed } from '../src/game/systems/playerMovement';
import { agentSegmentIsWalkable, findPath, isAgentWalkable } from '../src/game/systems/pathfinding';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { translate } from '../src/i18n/translations';

function overlaps(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

describe('Sprint 009 raccoon cottage', () => {
  const collision = cottageCollision(cottageConfig);

  it('places the configured existing cottage in the northern forest clearing', () => {
    expect(cottageConfig.texture).toBe('cottage');
    expect(cottageConfig.x).toBeGreaterThan(512);
    expect(cottageConfig.x).toBeLessThan(2560);
    expect(cottageConfig.y).toBeGreaterThan(512);
    expect(cottageConfig.y).toBeLessThan(1536);
    expect(cottageConfig.scale).toBeGreaterThan(0);
    expect(cottageConfig.depthY).toBe(collision.y + collision.height);
    expect(cottageConfig.interaction.panel).toBe('cottage');
  });

  it('keeps the building collision separate from every existing vegetation base', () => {
    for (const instance of createWorldVegetationInstances()) {
      expect(overlaps(collision, vegetationCollision(instance)), instance.id).toBe(false);
    }
  });

  it('connects a smooth dedicated branch to the existing north path and the door', () => {
    const main = pathsConfig.find(path => path.id === 'central-forest-path')!;
    const branch = pathsConfig.find(path => path.id === 'cottage-path')!;
    expect(main.points).toContainEqual(branch.points[0]);
    expect(branch.points.at(-1)).toEqual({ x: cottageConfig.interaction.x, y: cottageConfig.interaction.y });
    expect(branch.points.length).toBeGreaterThanOrEqual(6);
    const departure = branch.points[1];
    expect(departure.x).toBeLessThan(branch.points[0].x);
    expect(departure.y).toBeLessThan(branch.points[0].y);
  });

  it('shows the interaction only inside the configured door radius', () => {
    const interaction = cottageConfig.interaction;
    expect(interactionDistance({ x: interaction.x, y: interaction.y }, interaction)).toBe(0);
    expect(nearestWorldInteraction({ x: interaction.x + interaction.radius - 1, y: interaction.y }, [interaction])?.id).toBe(interaction.id);
    expect(nearestWorldInteraction({ x: interaction.x + interaction.radius + 1, y: interaction.y }, [interaction])).toBeNull();
  });

  it('opens and closes the combined panel through explicit state actions', () => {
    expect(panelStateReducer(null, { type: 'open', panel: 'cottage' })).toBe('cottage');
    expect(panelStateReducer('cottage', { type: 'close' })).toBeNull();
    expect(panelStateReducer('cottage', { type: 'escape' })).toBeNull();
  });

  it('reuses the existing about copy, contact copy and contact links in RU and EN', () => {
    for (const lang of ['ru', 'en'] as const) {
      expect(translate(lang, cottagePanelConfig.about.bodyKey)).not.toBe(cottagePanelConfig.about.bodyKey);
      expect(translate(lang, cottagePanelConfig.contact.bodyKey)).not.toBe(cottagePanelConfig.contact.bodyKey);
    }
    expect(cottagePanelConfig.links.map(link => link.href)).toEqual([
      'mailto:esaluter@mail.ru',
      'https://t.me/Esaluter',
      'https://ekaterinburg.hh.ru/resume/ce68cd30ff0293258a0039ed1f3335335a4346?hhtmFrom=applicant_profile',
    ]);
  });

  it('keeps walking speed unchanged and applies the configured Shift multiplier', () => {
    expect(playerConfig.runMultiplier).toBe(1.7);
    expect(playerMovementSpeed(false)).toBe(playerConfig.speed);
    expect(playerMovementSpeed(true)).toBe(playerConfig.speed * 1.7);
    expect(playerAnimationSpeed(false)).toBe(1);
    expect(playerAnimationSpeed(true)).toBe(1.7);
  });

  it('blocks direct passage through the house while keeping the door reachable by A*', () => {
    const obstacles = [
      ...createWorldVegetationInstances().map(vegetationCollision),
      ...riversConfig.flatMap(river => buildRiverCollisionRects(sampleRiver(river))),
      collision,
    ];
    const route = findPath(worldConfig.spawn, cottageConfig.interaction, obstacles, worldConfig);
    expect(route.length).toBeGreaterThan(1);
    expect(route.slice(1).every((point, index) =>
      agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
    expect(agentSegmentIsWalkable(
      { x: collision.x - 40, y: collision.y + collision.height / 2 },
      { x: collision.x + collision.width + 40, y: collision.y + collision.height / 2 },
      worldConfig.navigation,
      obstacles,
    )).toBe(false);
  });

  it('rejects the ambiguous overlap positions from manual QA while keeping four valid sides reachable', () => {
    const screenshotFailures = [
      { x: 1428, y: 1258 },
      { x: 1624, y: 1258 },
      { x: 1243, y: 1182 },
      { x: 1754, y: 1229 },
    ];
    for (const point of screenshotFailures) {
      expect(isAgentWalkable(point, worldConfig.navigation, [collision]), `${point.x}:${point.y}`).toBe(false);
    }

    const validSides = [
      cottageConfig.interaction,
      { x: 1170, y: 1182 },
      { x: 1830, y: 1229 },
      { x: 1500, y: 1050 },
    ];
    for (const point of validSides) {
      expect(isAgentWalkable(point, worldConfig.navigation, [collision]), `${point.x}:${point.y}`).toBe(true);
    }
  });
});
