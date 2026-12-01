import { describe, expect, it } from 'vitest';
import { pathsConfig } from '../src/config';
import { samplePath } from '../src/game/systems/pathGeometry';
import { buildPathOutline } from '../src/game/systems/pathMaskGeometry';

describe('path mask geometry', () => {
  it('turns every dense path sample set into one bounded outline', () => {
    pathsConfig.forEach(path => {
      const samples = samplePath(path);
      const outline = buildPathOutline(samples, 18);
      expect(outline).toHaveLength(samples.length * 2);
      expect(outline.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
    });
  });

  it('keeps the centerline inside the outline envelope', () => {
    pathsConfig.forEach(path => {
      const samples = samplePath(path);
      const outline = buildPathOutline(samples);
      const minX = Math.min(...outline.map(point => point.x));
      const maxX = Math.max(...outline.map(point => point.x));
      const minY = Math.min(...outline.map(point => point.y));
      const maxY = Math.max(...outline.map(point => point.y));
      samples.forEach(sample => {
        expect(sample.x).toBeGreaterThanOrEqual(minX);
        expect(sample.x).toBeLessThanOrEqual(maxX);
        expect(sample.y).toBeGreaterThanOrEqual(minY);
        expect(sample.y).toBeLessThanOrEqual(maxY);
      });
    });
  });
});
