import { describe, expect, it } from 'vitest';
import { assetsConfig, groundMapConfig, surfaceTypesConfig, worldConfig } from '../src/config';
import { createGroundLayout } from '../src/game/systems/groundLayout';

describe('Sprint 002 ground system', () => {
  const region = groundMapConfig.regions.find(candidate => candidate.id === 'expanded-forest-ground')!;
  const surface = surfaceTypesConfig[region.surface];

  it('preserves complete grass coverage of the old world and the western transition fringe', () => {
    expect({ width: region.width, height: region.height }).toEqual({ width: 5632, height: 4096 });
    expect({ x: region.x, y: region.y }).toEqual({ x: -512, y: 0 });
    expect(region.x + region.width).toBe(5120);
    expect(region.x + region.width).toBeLessThan(worldConfig.maxX);
  });

  it('creates a stable layout from the fixed seed', () => {
    const first = createGroundLayout(region, surface);
    const second = createGroundLayout(region, surface);
    expect(first).toEqual(second);
    expect(first).toHaveLength(88);
  });

  it('keeps every tile inside the configured region', () => {
    for (const tile of createGroundLayout(region, surface)) {
      expect(tile.x).toBeGreaterThanOrEqual(region.x);
      expect(tile.y).toBeGreaterThanOrEqual(region.y);
      expect(tile.x + tile.size).toBeLessThanOrEqual(region.x + region.width);
      expect(tile.y + tile.size).toBeLessThanOrEqual(region.y + region.height);
    }
  });

  it('uses replaceable configured image assets and weighted variants', () => {
    expect(surface.variants.length).toBeGreaterThan(1);
    expect(assetsConfig.ground[surface.baseTexture]).toMatch(/assets\/ground\/.+\.png$/);
    expect(surface.variants.reduce((sum, variant) => sum + variant.weight, 0)).toBeGreaterThan(0);
    for (const variant of surface.variants) {
      expect(assetsConfig.ground[variant.texture]).toMatch(/assets\/ground\/.+\.png$/);
      expect(variant.overlayAlpha).toBeGreaterThanOrEqual(0);
      expect(variant.overlayAlpha).toBeLessThan(0.2);
    }
  });

  it('keeps future manual surface overlays empty in this sprint', () => {
    expect(groundMapConfig.overlays).toEqual([]);
  });
});
