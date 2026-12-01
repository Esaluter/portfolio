import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { assetsConfig, groundMapConfig, surfaceTypesConfig, worldConfig } from '../src/config';
import { WorldMap } from '../src/components/WorldMap';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { parseEditorLayout, serializeEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import { clampToWorld } from '../src/game/systems/worldGeometry';
import groundRendererSource from '../src/game/systems/GroundRenderer.ts?raw';

describe('Sprint 021 Northern Expansion', () => {
  it('extends only north while preserving every established edge and spawn coordinate', () => {
    expect(worldConfig).toMatchObject({
      x: -3072, y: -4096, width: 10240, height: 10240,
      maxX: 7168, maxY: 6144, spawn: { x: 2050, y: 2050 },
    });
    expect(clampToWorld({ x: 0, y: -9999 }, worldConfig, { halfWidth: 23, halfHeight: 16 }))
      .toEqual({ x: 0, y: -4080 });
    expect(worldConfig.navigation.walkablePolygons[0]).toContainEqual({ x: -3071, y: -4095 });
  });

  it('renders the supplied snow PNG as one static repeating TileSprite', () => {
    const snow = groundMapConfig.regions.find(region => region.id === 'northern-snow-ground')!;
    expect(snow).toMatchObject({ surface: 'snow', x: -3072, y: -4096, width: 10240, height: 4096 });
    expect(surfaceTypesConfig.snow).toMatchObject({ baseTexture: 'snow-ground', renderMode: 'tile-sprite', tileScale: 1.25 });
    expect(assetsConfig.ground['snow-ground']).toMatch(/assets\/biomes\/snow\/snow_ground_seamless\.png$/);
    expect(groundRendererSource).toContain('this.scene.add.tileSprite');
    expect(groundRendererSource).not.toContain('update(');
  });

  it('keeps the old ground rectangles intact and places irregular transition masks only north of y=0', () => {
    expect(groundMapConfig.regions.find(region => region.id === 'expanded-forest-ground'))
      .toMatchObject({ x: -512, y: 0, width: 5632, height: 4096 });
    expect(groundMapConfig.regions.find(region => region.id === 'golden-sands-core'))
      .toMatchObject({ x: -3072, y: 0, width: 2560, height: 4096 });
    const transitions = groundMapConfig.regions.filter(region => region.id.startsWith('northern-') && region.clipPoints);
    expect(transitions).toHaveLength(3);
    expect(transitions.flatMap(region => region.clipPoints ?? []).every(point => point.y <= 0)).toBe(true);
    expect(transitions.some(region => new Set(region.clipPoints?.map(point => point.y)).size > 3)).toBe(true);
  });

  it('updates the map extent and exposes the snow biome without moving existing landmarks', () => {
    const markup = renderToStaticMarkup(<WorldMap
      lang="ru"
      position={{ x: 2050, y: 2050, view: { x: 1400, y: 1500, width: 1280, height: 720 } }}
      largeOpen={false}
      onOpenLarge={() => undefined}
      onCloseLarge={() => undefined}
      onOpenPanel={() => undefined}
    />);
    expect(markup).toContain('viewBox="-3072 -4096 10240 10240"');
    expect(markup).toContain('world-map-snow');
    expect(worldConfig.biomes.find(biome => biome.id === 'northern-snow'))
      .toMatchObject({ x: -3072, y: -4096, width: 10240, height: 4096 });
  });

  it('keeps JSON v1 and navigation valid for negative northern Y coordinates', () => {
    const layout: EditorLayout = {
      version: 1,
      objects: [{ id: 'north-object', assetId: 'desert-rock-medium', x: 1200, y: -3400, scale: 1, rotation: 0 }],
      roads: [{ id: 'north-road', material: 'gravel', width: 96, points: [{ x: 1000, y: -3600 }, { x: 1800, y: -2900 }] }],
      waters: [{ id: 'north-water', kind: 'lake', width: 120, points: [{ x: 2400, y: -3500 }, { x: 2800, y: -3400 }, { x: 2600, y: -3000 }] }],
    };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
    const route = findPath(worldConfig.spawn, { x: 2050, y: -3600 }, [], worldConfig);
    expect(route.length).toBeGreaterThan(2);
    expect(route.slice(1).every((point, index) => agentSegmentIsWalkable(route[index], point, worldConfig.navigation, []))).toBe(true);
  });
});
