import { describe, expect, it } from 'vitest';
import { pathsConfig, riversConfig, worldConfig } from '../src/config';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { buildRiverOutline, distanceFromRiver, riverFlowSections, sampleRiver } from '../src/game/systems/riverGeometry';
import { samplePath } from '../src/game/systems/pathGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';

describe('Sprint 008 first forest river', () => {
  const river = riversConfig[0];
  const samples = sampleRiver(river);
  const collisions = buildRiverCollisionRects(samples);

  it('builds a deterministic continuous curved channel with configurable width', () => {
    expect(sampleRiver(river)).toEqual(samples);
    expect(samples.length).toBeGreaterThan(100);
    expect(samples.slice(1).every((sample, index) =>
      Math.hypot(sample.x - samples[index].x, sample.y - samples[index].y) < 24)).toBe(true);
    expect(Math.min(...samples.map(sample => sample.radius * 2))).toBeGreaterThan(100);
    expect(Math.max(...samples.map(sample => sample.radius * 2))).toBeLessThan(160);
  });

  it('extends through the east forest toward the lake and stays clear of the road network', () => {
    expect(Math.min(...samples.map(sample => sample.x))).toBeGreaterThan(3200);
    expect(Math.max(...samples.map(sample => sample.y))).toBeGreaterThan(2700);
    expect(Math.max(...samples.map(sample => sample.y))).toBeLessThan(2900);
    const pathSamples = pathsConfig.slice(0, 4).flatMap(path => samplePath(path));
    let clearance = Number.POSITIVE_INFINITY;
    for (const water of samples) for (const path of pathSamples) {
      clearance = Math.min(clearance, Math.hypot(water.x - path.x, water.y - path.y) - water.radius - path.radius);
    }
    expect(clearance).toBeGreaterThan(20);
  });

  it('keeps all existing vegetation bases outside the river and preserves their data', () => {
    const vegetation = createWorldVegetationInstances();
    expect(vegetation).toHaveLength(38);
    for (const instance of vegetation) {
      expect(distanceFromRiver(instance, samples), instance.id).toBeGreaterThan(55);
    }
  });

  it('uses a compact deterministic collision chain that covers the whole channel', () => {
    expect(buildRiverCollisionRects(samples)).toEqual(collisions);
    expect(collisions.length).toBeGreaterThan(5);
    expect(collisions.length).toBeLessThan(30);
    for (const sample of samples) {
      expect(collisions.some(rect =>
        sample.x >= rect.x && sample.x <= rect.x + rect.width
        && sample.y >= rect.y && sample.y <= rect.y + rect.height)).toBe(true);
    }
  });

  it('derives local flow directions from successive parts of the route', () => {
    const sections = riverFlowSections(samples, river.flowSections);
    expect(sections).toHaveLength(river.flowSections);
    expect(sections.every(section => section.direction.y > 0.25)).toBe(true);
    expect(new Set(sections.map(section => Math.sign(section.direction.x))).size).toBeGreaterThan(1);
    expect(sections.every(section =>
      Math.abs(Math.hypot(section.direction.x, section.direction.y) - 1) < 0.000_001)).toBe(true);
  });

  it('tapers the two bank bands before the open lake mouth', () => {
    const water = buildRiverOutline(samples);
    const bank = buildRiverOutline(samples, river.bank.wetEarth, true);
    const half = water.length / 2;
    expect(bank[half - 1]).toEqual(water[half - 1]);
    expect(bank[half]).toEqual(water[half]);
  });

  it('keeps land on both sides reachable through dry routes', () => {
    const obstacles = [
      ...createWorldVegetationInstances().map(vegetationCollision),
      ...collisions,
    ];
    const destinations = [
      { x: 3260, y: 900 },
      { x: 3525, y: 900 },
      { x: 3460, y: 2070 },
    ];
    for (const destination of destinations) {
      const route = findPath(worldConfig.spawn, destination, obstacles, worldConfig);
      expect(route.length, `${destination.x}:${destination.y}`).toBeGreaterThan(1);
      expect(route.slice(1).every((point, index) =>
        agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
    }
  });
});
