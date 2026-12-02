import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { lakeConfig, pathsConfig, projectsConfig, riversConfig, workshopConfig, worldConfig } from '../src/config';
import { Panel } from '../src/components/Panel';
import { buildLakeCollisionRects, distanceFromLakeBoundary, lakeBounds, pointInLake, smoothLakeOutline } from '../src/game/systems/lakeGeometry';
import { workshopCollision } from '../src/game/systems/workshopGeometry';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { distanceFromRiver, sampleRiver } from '../src/game/systems/riverGeometry';
import { samplePath } from '../src/game/systems/pathGeometry';
import { agentSegmentIsWalkable, findPath, isAgentWalkable } from '../src/game/systems/pathfinding';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { translate } from '../src/i18n/translations';

function overlaps(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

describe('Sprint 010 lake and project workshop', () => {
  const river = riversConfig[0];
  const riverSamples = sampleRiver(river);
  const riverObstacles = buildRiverCollisionRects(riverSamples);
  const lakeObstacles = buildLakeCollisionRects(lakeConfig);
  const building = workshopCollision(workshopConfig);
  const vegetation = createWorldVegetationInstances();
  const obstacles = [
    ...vegetation.map(vegetationCollision),
    ...riverObstacles,
    ...lakeObstacles,
    building,
  ];

  it('keeps the original river controls and adds a long curved southern reach into the lake', () => {
    expect(river.points.slice(0, 7)).toEqual([
      { x: 3400, y: 512 }, { x: 3335, y: 730 }, { x: 3430, y: 965 },
      { x: 3350, y: 1190 }, { x: 3405, y: 1390 }, { x: 3460, y: 1545 }, { x: 3480, y: 1680 },
    ]);
    expect(river.points.at(-1)!.y).toBeGreaterThan(2600);
    expect(pointInLake(river.points.at(-1)!, lakeConfig)).toBe(true);
    expect(river.roundEnd).toBe(false);
    expect(riverSamples.slice(1).every((sample, index) =>
      Math.hypot(sample.x - riverSamples[index].x, sample.y - riverSamples[index].y) < 24)).toBe(true);
  });

  it('defines an irregular configurable lake with compact deterministic water collisions', () => {
    const bounds = lakeBounds(lakeConfig.points);
    expect(lakeConfig.points.length).toBeGreaterThanOrEqual(10);
    expect(bounds.width).toBeGreaterThan(500);
    expect(bounds.height).toBeGreaterThan(450);
    expect(bounds.width).not.toBe(bounds.height);
    expect(smoothLakeOutline(lakeConfig.points)).toHaveLength(lakeConfig.points.length * 8);
    expect(buildLakeCollisionRects(lakeConfig)).toEqual(lakeObstacles);
    expect(lakeObstacles.length).toBeGreaterThan(5);
    expect(lakeObstacles.length).toBeLessThan(20);
    expect(isAgentWalkable({ x: 3300, y: 3000 }, worldConfig.navigation, lakeObstacles)).toBe(false);
  });

  it('keeps every configured path on dry land and connects the workshop branch to its door', () => {
    const branch = pathsConfig.find(path => path.id === 'workshop-path')!;
    const main = pathsConfig.find(path => path.id === 'central-forest-path')!;
    expect(main.points).toContainEqual(branch.points[0]);
    expect(branch.points.at(-1)).toEqual({ x: workshopConfig.interaction.x, y: workshopConfig.interaction.y });
    for (const path of pathsConfig.slice(0, 4)) {
      for (const sample of samplePath(path)) {
        expect(pointInLake(sample, lakeConfig), `${path.id}:lake`).toBe(false);
        expect(distanceFromRiver(sample, riverSamples), `${path.id}:river`).toBeGreaterThan(sample.radius);
      }
    }
  });

  it('uses one coherent workshop foundation and keeps it clear of water and vegetation', () => {
    expect(workshopConfig.texture).toBe('workshop');
    expect(workshopConfig.depthY).toBe(building.y + building.height);
    expect(lakeObstacles.some(rect => overlaps(rect, building))).toBe(false);
    expect(riverObstacles.some(rect => overlaps(rect, building))).toBe(false);
    expect(vegetation.map(vegetationCollision).some(rect => overlaps(rect, building))).toBe(false);
    expect(vegetation.every(instance => Math.hypot(instance.x - workshopConfig.x, instance.y - workshopConfig.y) >= 520)).toBe(true);
    expect(vegetation.every(instance => !pointInLake(instance, lakeConfig) && distanceFromLakeBoundary(instance, lakeConfig) >= 90)).toBe(true);
    expect(vegetation).toHaveLength(38);
  });

  it('keeps the workshop reachable by a dry A* route without making water walkable', () => {
    const route = findPath(worldConfig.spawn, workshopConfig.interaction, obstacles, worldConfig);
    expect(route.length).toBeGreaterThan(1);
    expect(route.slice(1).every((point, index) =>
      agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
    expect(agentSegmentIsWalkable({ x: 2900, y: 3000 }, { x: 3600, y: 3000 }, worldConfig.navigation, obstacles)).toBe(false);
  });

  it('links the workshop panel to the current portfolio in both languages', () => {
    expect(translate('ru', workshopConfig.interaction.labelKey)).toBe('Портфолио проектов');
    expect(translate('en', workshopConfig.interaction.labelKey)).toBe('Project Portfolio');
    expect(projectsConfig.laboratory.href).toBe('/portfolio/');

    const ruMarkup = renderToStaticMarkup(<Panel panel="laboratory" lang="ru" onClose={() => undefined} />);
    const enMarkup = renderToStaticMarkup(<Panel panel="laboratory" lang="en" onClose={() => undefined} />);
    expect(ruMarkup).toContain('Портфолио проектов');
    expect(ruMarkup).toContain('/portfolio/?lang=ru');
    expect(ruMarkup).toContain('Откройте каталог профессиональных и личных проектов');
    expect(ruMarkup.match(/<a\b/g)).toHaveLength(1);
    expect(enMarkup).toContain('Project Portfolio');
    expect(enMarkup).toContain('/portfolio/?lang=en');
    expect(enMarkup).toContain('Explore a collection of professional and personal projects');
    expect(enMarkup.match(/<a\b/g)).toHaveLength(1);
  });
});
