import { describe, expect, it } from 'vitest';
import {
  desertConfig,
  groundMapConfig,
  pathsConfig,
  surfaceTypesConfig,
  worldConfig,
  worldLocationsConfig,
} from '../src/config';
import { createGroundLayout } from '../src/game/systems/groundLayout';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { parseEditorLayout, serializeEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';

describe('Sprint 016 Golden Sands expansion and release preparation', () => {
  it('extends the world 1280 units west without moving the established eastern world', () => {
    expect(worldConfig.x).toBe(-3072);
    expect(worldConfig.maxX).toBeGreaterThanOrEqual(5120);
    expect(worldConfig.maxY).toBeGreaterThanOrEqual(4096);
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
    expect(worldLocationsConfig.slice(0, 2).map(({ id, x, y }) => ({ id, x, y }))).toEqual([
      { id: 'analytics', x: 3980, y: 1790 },
      { id: 'games', x: 3970, y: 1210 },
    ]);
  });

  it('uses one deterministic opaque desert region after transition cleanup', () => {
    const mainRegions = groundMapConfig.regions.filter(region =>
      ['golden-sands-transition-dry-grass', 'golden-sands-transition-rocky-soil', 'golden-sands-core'].includes(region.id));
    const patches = groundMapConfig.regions.filter(region => region.id.startsWith('golden-sands-patch-'));
    expect(mainRegions).toHaveLength(1);
    expect(mainRegions.every(region => region.clipPoints === undefined)).toBe(true);
    expect(mainRegions.map(region => region.surface)).toEqual(['desert-sand']);
    expect(mainRegions.every(region => region.alpha === undefined)).toBe(true);
    expect(patches).toHaveLength(0);
  });

  it('keeps sand quadrants in their seamless orientation and leaves grass orientation unchanged', () => {
    const desertRegion = groundMapConfig.regions.find(region => region.id === 'golden-sands-core')!;
    const first = createGroundLayout(desertRegion, surfaceTypesConfig['desert-sand']);
    const second = createGroundLayout(desertRegion, surfaceTypesConfig['desert-sand']);
    expect(first).toEqual(second);
    expect(first.every(tile => !tile.flipX && !tile.flipY)).toBe(true);
    const grassRegion = groundMapConfig.regions.find(region => region.id === 'expanded-forest-ground')!;
    expect(createGroundLayout(grassRegion, surfaceTypesConfig.grass).every(tile => !tile.flipX && !tile.flipY)).toBe(true);
  });

  it('keeps one continuous navigable road through the expanded desert', () => {
    const path = pathsConfig.find(candidate => candidate.id === desertConfig.pathId)!;
    expect(path.points[0]).toEqual({ x: 512, y: 2050 });
    expect(path.points.at(-1)).toEqual({ x: -2800, y: 2100 });
    expect(path.points.filter(point => point.x < -1792).length).toBeGreaterThan(2);
    const obstacles = desertConfig.decor
      .filter(item => item.type !== 'dry-grass')
      .map(item => ({ x: item.x - 45, y: item.y - 45, width: 90, height: 90 }));
    const route = findPath(path.points[0], path.points.at(-1)!, obstacles, worldConfig);
    expect(route.length).toBeGreaterThan(2);
    expect(route.slice(1).every((point, index) =>
      agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
  });

  it('keeps editor JSON compatible across both the old and newly added negative coordinate ranges', () => {
    const layout: EditorLayout = {
      version: 1,
      objects: [
        { id: 'old-desert', assetId: 'desert-cactus-large', x: -1000, y: 1800, scale: 1, rotation: 0 },
        { id: 'expanded-desert', assetId: 'desert-cactus-large', x: -2900, y: 900, scale: 1, rotation: 0 },
      ],
    };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
  });

  it('keeps the desert population moderate and built only from established object types', () => {
    expect(desertConfig.decor).toHaveLength(26);
    expect(new Set(desertConfig.decor.map(item => item.type))).toEqual(new Set(['cactus', 'rocks', 'dry-grass']));
    expect(desertConfig.decor.filter(item => item.x < -1792)).toHaveLength(11);
    expect(desertConfig.decor.filter(item => item.x > -700)).toHaveLength(8);
  });
});
