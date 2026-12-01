import { describe, expect, it } from 'vitest';
import {
  assetsConfig,
  groundMapConfig,
  pathsConfig,
  vegetationInstancesConfig,
  vegetationTypesConfig,
  worldConfig,
} from '../src/config';
import { samplePath } from '../src/game/systems/pathGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { vegetationCollision, vegetationDepth } from '../src/game/systems/vegetationGeometry';

describe('Sprint 004 vegetation system', () => {
  it('defines five independent types and one instance of each', () => {
    expect(Object.keys(vegetationTypesConfig)).toHaveLength(7);
    expect(vegetationInstancesConfig).toHaveLength(5);
    expect(new Set(vegetationInstancesConfig.map(instance => instance.id)).size).toBe(5);
    expect(new Set(vegetationInstancesConfig.map(instance => instance.type)).size).toBe(5);
  });

  it('uses replaceable transparent PNG asset paths and valid anchors', () => {
    for (const type of Object.values(vegetationTypesConfig)) {
      expect(assetsConfig.vegetation[type.texture]).toMatch(/assets\/vegetation\/.+\.png$/);
      expect(type.scale).toBeGreaterThan(0);
      expect(type.anchor.x).toBeGreaterThanOrEqual(0);
      expect(type.anchor.x).toBeLessThanOrEqual(1);
      expect(type.anchor.y).toBeGreaterThan(0.8);
      expect(type.anchor.y).toBeLessThanOrEqual(1);
    }
  });

  it('keeps all bases and compact trunk collisions inside the grass region', () => {
    const region = groundMapConfig.regions.find(candidate => candidate.id === 'expanded-forest-ground')!;
    for (const instance of vegetationInstancesConfig) {
      const collision = vegetationCollision(instance);
      expect(instance.x).toBeGreaterThan(region.x);
      expect(instance.x).toBeLessThan(region.x + region.width);
      expect(instance.y).toBeGreaterThan(region.y);
      expect(instance.y).toBeLessThan(region.y + region.height);
      expect(collision.x).toBeGreaterThan(region.x);
      expect(collision.y).toBeGreaterThan(region.y);
      expect(collision.x + collision.width).toBeLessThan(region.x + region.width);
      expect(collision.y + collision.height).toBeLessThan(region.y + region.height);
      expect(collision.width).toBeLessThanOrEqual(48);
      expect(collision.height).toBeLessThanOrEqual(32);
    }
  });

  it('places every collision away from the configured path surface', () => {
    const samples = samplePath(pathsConfig[0]);
    for (const instance of vegetationInstancesConfig) {
      const collision = vegetationCollision(instance);
      const center = { x: collision.x + collision.width / 2, y: collision.y + collision.height / 2 };
      const distance = Math.min(...samples.map(sample => Math.hypot(sample.x - center.x, sample.y - center.y) - sample.radius));
      expect(distance, instance.id).toBeGreaterThan(28);
    }
  });

  it('sorts vegetation by its world-space base coordinate', () => {
    for (const instance of vegetationInstancesConfig) expect(vegetationDepth(instance.y)).toBe(instance.y);
  });

  it('routes click movement around a trunk-sized obstacle', () => {
    const obstacle = vegetationCollision(vegetationInstancesConfig[0]);
    const start = { x: obstacle.x - 60, y: obstacle.y + obstacle.height / 2 };
    const goal = { x: obstacle.x + obstacle.width + 60, y: obstacle.y + obstacle.height / 2 };
    expect(agentSegmentIsWalkable(start, goal, worldConfig.navigation, [obstacle])).toBe(false);
    const route = findPath(start, goal, [obstacle], worldConfig);
    expect(route.length).toBeGreaterThan(2);
    expect(route.slice(1).every((point, index) => agentSegmentIsWalkable(route[index], point, worldConfig.navigation, [obstacle]))).toBe(true);
  });
});
