import { describe, expect, it } from 'vitest';
import { WORLD_LAYER_IDS, worldConfig } from '../src/config';
import { clampToWorld, minimumCoverZoom } from '../src/game/systems/worldGeometry';

describe('Sprint 001 world foundation', () => {
  it('preserves the original spawn and eastern edge while the world extends west', () => {
    expect({ x: worldConfig.x, y: worldConfig.y, width: worldConfig.width, height: worldConfig.height, maxX: worldConfig.maxX, maxY: worldConfig.maxY })
      .toEqual({ x: -3072, y: -4096, width: 10240, height: 10240, maxX: 7168, maxY: 6144 });
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
    expect(worldConfig.groundColor).toBeTypeOf('number');
  });

  it('keeps future layers in a stable back-to-front order', () => {
    expect(WORLD_LAYER_IDS).toEqual(['ground', 'groundDetails', 'objects', 'overhead', 'atmosphere']);
    const depths = WORLD_LAYER_IDS.map(id => worldConfig.layers[id]);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it('clamps destinations to the full player footprint', () => {
    const footprint = { halfWidth: 23, halfHeight: 16 };
    expect(clampToWorld({ x: -9999, y: 9999 }, worldConfig, footprint)).toEqual({ x: -3049, y: 6128 });
    expect(clampToWorld(worldConfig.spawn, worldConfig, footprint)).toEqual(worldConfig.spawn);
  });

  it('calculates the zoom needed to keep the camera inside the world', () => {
    expect(minimumCoverZoom({ width: 1920, height: 1080 }, worldConfig)).toBeCloseTo(Math.max(1920 / 10240, 1080 / 10240));
    expect(minimumCoverZoom({ width: 1000, height: 2000 }, worldConfig)).toBeCloseTo(2000 / 10240);
  });
});
