import { describe, expect, it } from 'vitest';
import {
  assetsConfig,
  bridgeConfig,
  groundMapConfig,
  meadowVegetationInstancesConfig,
  pathsConfig,
  riversConfig,
  surfaceTypesConfig,
  worldConfig,
} from '../src/config';
import { createGroundLayout } from '../src/game/systems/groundLayout';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { samplePath } from '../src/game/systems/pathGeometry';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { distanceFromRiver, sampleRiver } from '../src/game/systems/riverGeometry';
import { distanceFromPath } from '../src/game/systems/vegetationPlacement';

describe('Sprint 011 world expansion, meadow and bridge', () => {
  const riverSamples = sampleRiver(riversConfig[0]);
  const solidRiver = buildRiverCollisionRects(riverSamples);
  const bridgedRiver = buildRiverCollisionRects(riverSamples, 11, [bridgeConfig.passage]);

  it('preserves the Sprint 011 eastern edge, spawn and deterministic forest coverage', () => {
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
    expect(worldConfig.maxX).toBeGreaterThanOrEqual(5120);
    expect(worldConfig.maxY).toBeGreaterThanOrEqual(4096);
    const forest = groundMapConfig.regions.find(region => region.id === 'expanded-forest-ground')!;
    expect(forest).toMatchObject({ x: -512, y: 0, width: 5632, height: 4096 });
    expect(createGroundLayout(forest, surfaceTypesConfig.grass)).toHaveLength(88);
  });

  it('retires the irregular demo meadow while keeping its material readable for old data', () => {
    const meadow = groundMapConfig.regions.find(region => region.id === 'east-forest-meadow');
    expect(meadow).toBeUndefined();
    expect(surfaceTypesConfig['forest-meadow'].tint).not.toBe(surfaceTypesConfig.grass.tint);
  });

  it('uses project-local transparent PNGs for the bridge and both new plants', () => {
    expect(assetsConfig.objects[bridgeConfig.texture]).toMatch(/assets\/objects\/meadow-bridge\.png$/);
    expect(assetsConfig.vegetation['flowering-tree']).toMatch(/flowering-tree\.png$/);
    expect(assetsConfig.vegetation['berry-shrub']).toMatch(/berry-shrub\.png$/);
    expect(meadowVegetationInstancesConfig).toHaveLength(8);
    expect(new Set(meadowVegetationInstancesConfig.map(instance => instance.type)))
      .toEqual(new Set(['flowering-tree', 'berry-shrub']));
  });

  it('keeps water solid outside the configured bridge passage', () => {
    expect(agentSegmentIsWalkable({ x: 3200, y: 1190 }, { x: 3560, y: 1190 }, worldConfig.navigation, solidRiver)).toBe(false);
    expect(agentSegmentIsWalkable({ x: 3200, y: 1190 }, { x: 3560, y: 1190 }, worldConfig.navigation, bridgedRiver)).toBe(false);
  });

  it('opens a physical and A* route across the river only on the bridge', () => {
    const start = { x: bridgeConfig.passage.x - 70, y: bridgeConfig.y };
    const goal = { x: bridgeConfig.passage.x + bridgeConfig.passage.width + 70, y: bridgeConfig.y };
    expect(agentSegmentIsWalkable(start, goal, worldConfig.navigation, solidRiver)).toBe(false);
    expect(agentSegmentIsWalkable(start, goal, worldConfig.navigation, bridgedRiver)).toBe(true);
    const route = findPath(start, goal, bridgedRiver, worldConfig);
    expect(route.length).toBeGreaterThan(1);
    expect(route.slice(1).every((point, index) =>
      agentSegmentIsWalkable(route[index], point, worldConfig.navigation, bridgedRiver))).toBe(true);
  });

  it('keeps meadow vegetation away from water and the expanded road network', () => {
    const pathSamples = pathsConfig.flatMap(path => samplePath(path));
    for (const instance of meadowVegetationInstancesConfig) {
      expect(distanceFromRiver(instance, riverSamples), instance.id).toBeGreaterThan(70);
      expect(distanceFromPath(instance, pathSamples), instance.id).toBeGreaterThan(54);
    }
  });
});
