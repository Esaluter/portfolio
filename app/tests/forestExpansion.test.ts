import { describe, expect, it } from 'vitest';
import {
  forestExpansionConfig,
  forestVegetationGenerationConfig,
  forestZonesConfig,
  groundMapConfig,
  pathsConfig,
  surfaceTypesConfig,
  vegetationInstancesConfig,
  worldConfig,
  type CollisionRect,
} from '../src/config';
import { createGroundLayout } from '../src/game/systems/groundLayout';
import { samplePath } from '../src/game/systems/pathGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import {
  createWorldVegetationInstances,
  distanceFromPath,
  generateForestVegetation,
  vegetationTypeCounts,
  vegetationZone,
} from '../src/game/systems/vegetationPlacement';

function overlaps(a: CollisionRect, b: CollisionRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

describe('Sprint 006 forest expansion', () => {
  it('defines the exact 3072x3072 bounds and a contiguous 3x3 zone grid', () => {
    expect(forestExpansionConfig.bounds).toEqual({ x: 512, y: 512, width: 3072, height: 3072 });
    expect(forestZonesConfig).toHaveLength(9);
    expect(new Set(forestZonesConfig.map(zone => zone.id)).size).toBe(9);
    expect(new Set(forestZonesConfig.map(zone => `${zone.column}:${zone.row}`)).size).toBe(9);
    expect(forestZonesConfig.find(zone => zone.isCentral)).toMatchObject({
      id: 'forest-center', x: 1536, y: 1536, width: 1024, height: 1024,
    });
  });

  it('keeps the four central ground tiles identical to the former 1024 region', () => {
    const region = groundMapConfig.regions.find(candidate => candidate.id === 'expanded-forest-ground')!;
    const surface = surfaceTypesConfig[region.surface];
    const expanded = createGroundLayout(region, surface).filter(tile =>
      tile.x >= 1536 && tile.x < 2560 && tile.y >= 1536 && tile.y < 2560);
    const former = createGroundLayout({
      id: 'former-central', surface: 'grass', x: 1536, y: 1536,
      width: 1024, height: 1024, seed: region.seed, showBoundary: true,
    }, surface);
    expect(expanded.map(({ x, y, texture, cropX, cropY }) => ({ x, y, texture, cropX, cropY })))
      .toEqual(former.map(({ x, y, texture, cropX, cropY }) => ({ x, y, texture, cropX, cropY })));
  });

  it('generates exactly 25 stable instances, five of every type', () => {
    const first = generateForestVegetation();
    expect(first).toEqual(generateForestVegetation());
    expect(first).toHaveLength(25);
    expect(vegetationTypeCounts(first)).toEqual(forestVegetationGenerationConfig.counts);
    expect(new Set(first.map(instance => instance.id)).size).toBe(25);
  });

  it('preserves the original 30 forest objects before the eight Sprint 011 meadow additions', () => {
    const all = createWorldVegetationInstances();
    expect(all).toHaveLength(38);
    expect(all.slice(0, 5)).toEqual(vegetationInstancesConfig);
    expect(vegetationTypeCounts(all.slice(0, 30))).toEqual({ deciduous: 6, spruce: 6, birch: 6, poplar: 6, shrub: 6 });
  });

  it('uses all eight expansion zones while keeping the central zone unchanged', () => {
    const generated = generateForestVegetation();
    const zones = generated.map(vegetationZone);
    expect(zones.every(zone => zone && !zone.isCentral)).toBe(true);
    expect(new Set(zones.map(zone => zone!.id)).size).toBe(8);
  });

  it('keeps every physical collision separate and outside both paths', () => {
    const all = createWorldVegetationInstances();
    const generated = all.slice(vegetationInstancesConfig.length);
    const samples = pathsConfig.flatMap(path => samplePath(path));
    for (let index = 0; index < all.length; index += 1) {
      const collision = vegetationCollision(all[index]);
      for (let other = index + 1; other < all.length; other += 1) {
        expect(overlaps(collision, vegetationCollision(all[other])), `${all[index].id}/${all[other].id}`).toBe(false);
      }
    }
    for (const instance of generated) {
      expect(distanceFromPath(instance, samples), instance.id).toBeGreaterThanOrEqual(forestVegetationGenerationConfig.pathClearance);
      expect(Math.hypot(instance.x - worldConfig.spawn.x, instance.y - worldConfig.spawn.y))
        .toBeGreaterThanOrEqual(forestVegetationGenerationConfig.spawnClearance);
    }
  });

  it('forms one continuous north-south and west-east four-way crossing', () => {
    const [main, cross] = pathsConfig;
    expect(main.points[0].y).toBe(512);
    expect(main.points.at(-1)!.y).toBe(3584);
    expect(cross.points[0].x).toBe(512);
    expect(cross.points.at(-1)!.x).toBe(3584);
    const mainSamples = samplePath(main);
    const crossSamples = samplePath(cross);
    const nearest = Math.min(...mainSamples.flatMap(a => crossSamples.map(b => Math.hypot(a.x - b.x, a.y - b.y))));
    expect(nearest).toBeLessThan(4);
    for (const samples of [mainSamples, crossSamples]) {
      expect(samples.slice(1).every((sample, index) => Math.hypot(sample.x - samples[index].x, sample.y - samples[index].y) < 55)).toBe(true);
    }
  });

  it('keeps all four arms reachable with the generated trunk obstacles', () => {
    const obstacles = createWorldVegetationInstances().map(vegetationCollision);
    const arms = [
      { x: 2050, y: 620 }, { x: 2050, y: 3460 }, { x: 620, y: 2050 }, { x: 3460, y: 2070 },
    ];
    for (const arm of arms) {
      const route = findPath(worldConfig.spawn, arm, obstacles, worldConfig);
      expect(route.length, `${arm.x}:${arm.y}`).toBeGreaterThan(1);
      expect(route.slice(1).every((point, index) =>
        agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
    }
  });
});
