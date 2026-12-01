import { describe, expect, it } from 'vitest';
import {
  bridgeConfig,
  groundMapConfig,
  pathsConfig,
  worldLocationCollision,
  worldLocationPadsConfig,
  worldLocationsConfig,
} from '../src/config';
import { distanceFromPath, createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { samplePath } from '../src/game/systems/pathGeometry';
import { rectanglesOverlap } from '../src/game/systems/worldEditorModel';
import bridgeSource from '../src/game/systems/BridgeRenderer.ts?raw';
import editorSource from '../src/game/systems/WorldEditorController.ts?raw';
import pavingSource from '../src/game/systems/QuarterRenderer.ts?raw';

describe('Hotfix 017.1 world polish', () => {
  const locations = Object.fromEntries(worldLocationsConfig.map(location => [location.id, location]));

  it('moves the three destinations to separate pads and scales the warehouse proportionally', () => {
    expect(locations.cinema).toMatchObject({ x: -150, y: 1120, scale: 1.1 });
    expect(locations.github).toMatchObject({ x: 2800, y: 520, scale: 0.42 });
    expect(locations.warehouse).toMatchObject({ x: 4450, y: 2500, scale: 0.9 });
    expect(locations.warehouse.scale / 0.56).toBeGreaterThanOrEqual(1.5);
    expect(locations.warehouse.scale / 0.56).toBeLessThanOrEqual(2);
    expect(worldLocationPadsConfig.map(pad => pad.id)).toEqual(['cinema-pad', 'warehouse-pad', 'github-pad']);
    for (const location of [locations.cinema, locations.github, locations.warehouse]) {
      expect(location.interaction).toEqual(expect.objectContaining({
        x: location.x + location.interactionOffset.x,
        y: location.y + location.interactionOffset.y,
      }));
    }
  });

  it('keeps relocated foundations clear of vegetation bases and established roads', () => {
    const vegetation = createWorldVegetationInstances().map(vegetationCollision);
    const pathSamples = pathsConfig.flatMap(path => samplePath(path));
    for (const location of [locations.cinema, locations.github, locations.warehouse]) {
      const collision = worldLocationCollision(location);
      expect(vegetation.some(obstacle => rectanglesOverlap(collision, obstacle)), location.id).toBe(false);
      expect(distanceFromPath(location, pathSamples), location.id).toBeGreaterThan(100);
    }
    expect(Math.hypot(locations.warehouse.x - 4100, locations.warehouse.y - 2300)).toBeGreaterThan(380);
    expect(Math.hypot(locations.warehouse.x - 4800, locations.warehouse.y - 2260)).toBeGreaterThan(400);
  });

  it('uses a direct opaque sand boundary after Sprint 018 cleanup', () => {
    const transition = groundMapConfig.regions.filter(region => region.id.startsWith('golden-sands-transition-') || region.id === 'golden-sands-core');
    expect(transition.map(region => region.surface)).toEqual(['desert-sand']);
    expect(transition.every(region => region.alpha === undefined && region.clipPoints === undefined)).toBe(true);
    expect(groundMapConfig.regions.some(region => region.id.startsWith('golden-sands-patch-'))).toBe(false);
  });

  it('builds one mathematically wrapping gravel tile and masks it to all existing pad shapes', () => {
    expect(pavingSource).toContain("const GRAVEL_TILE_SIZE = 256");
    expect(pavingSource).toContain('[-GRAVEL_TILE_SIZE, 0, GRAVEL_TILE_SIZE]');
    expect(pavingSource).toContain('graphics.generateTexture(GRAVEL_TEXTURE');
    expect(pavingSource).toContain('quarterConfig.plaza.points');
    expect(pavingSource).toContain('worldLocationPadsConfig.forEach');
  });

  it('sorts the near bridge rail at its real foot line instead of permanently above the player', () => {
    expect(bridgeConfig.visual.nearRailDepthY).toBeGreaterThan(bridgeConfig.passage.y);
    expect(bridgeConfig.visual.nearRailDepthY).toBeLessThan(bridgeConfig.passage.y + bridgeConfig.passage.height);
    expect(1510).toBeLessThan(bridgeConfig.visual.nearRailDepthY);
    expect(1557).toBeLessThan(bridgeConfig.visual.nearRailDepthY);
    expect(1617).toBeGreaterThan(bridgeConfig.visual.nearRailDepthY);
    expect(bridgeSource).toContain('setDepth(bridgeConfig.visual.nearRailDepthY)');
  });

  it('uses camera worldView and preserves the exact pointer grab offset in the editor', () => {
    expect(editorSource).toContain('editorScreenToWorld(pointer, this.scene.cameras.main)');
    expect(editorSource).toContain('offset: { x: selected.x - point.x, y: selected.y - point.y }');
    expect(editorSource).toContain('editorDraggedPosition(point, this.dragging.offset)');
    expect(editorSource).toContain('visual.getBounds()');
  });
});
