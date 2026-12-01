import { describe, expect, it } from 'vitest';
import { pathsConfig } from '../src/config';
import { samplePath } from '../src/game/systems/pathGeometry';

describe('Sprint 003 forest path geometry', () => {
  const path = pathsConfig[0];

  it('builds a dense smooth route with exact endpoints', () => {
    const samples = samplePath(path);
    expect(samples.length).toBeGreaterThan(100);
    expect(samples[0]).toMatchObject(path.points[0]);
    expect(samples.at(-1)).toMatchObject(path.points.at(-1)!);
  });

  it('keeps width variation bounded and positive', () => {
    const radii = samplePath(path).map(sample => sample.radius);
    expect(Math.min(...radii)).toBeGreaterThan(path.width * 0.4);
    expect(Math.max(...radii)).toBeLessThan(path.width * 0.6);
  });

  it('is deterministic for the configured seed', () => {
    expect(samplePath(path)).toEqual(samplePath(path));
  });

  it('changes the route when a control point changes', () => {
    const moved = { ...path, points: path.points.map((point, index) => index === 3 ? { x: point.x + 120, y: point.y - 80 } : point) };
    expect(samplePath(moved)).not.toEqual(samplePath(path));
  });

  it('preserves both forest routes alongside the cottage and workshop branches', () => {
    expect(pathsConfig).toHaveLength(10);
    expect(path.id).toBe('central-forest-path');
    expect(pathsConfig[1].id).toBe('forest-cross-path');
    expect(pathsConfig[2].id).toBe('cottage-path');
    expect(pathsConfig[3].id).toBe('workshop-path');
    expect(pathsConfig[4].id).toBe('meadow-bridge-path');
    expect(pathsConfig[5].id).toBe('meadow-spine-path');
    expect(pathsConfig[6].id).toBe('meadow-south-path');
    expect(pathsConfig[7].id).toBe('games-clearing-path');
    expect(pathsConfig[8].id).toBe('quarter-warehouse-path');
    expect(pathsConfig[9].id).toBe('golden-sands-path');
    expect(path.width).toBeGreaterThanOrEqual(70);
    expect(path.width).toBeLessThanOrEqual(100);
  });
});
