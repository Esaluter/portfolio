import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  assetsConfig,
  buildDesertDecorCollisions,
  desertConfig,
  groundMapConfig,
  pathsConfig,
  worldConfig,
  worldEditorCatalog,
  worldLocationsConfig,
} from '../src/config';
import { WorldMap } from '../src/components/WorldMap';
import { clampCameraView, worldPercent } from '../src/components/worldMapGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { editorObjectCollision, parseEditorLayout, serializeEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import { clampToWorld } from '../src/game/systems/worldGeometry';

describe('Sprint 015 Golden Sands', () => {
  it('extends only west with negative coordinates while preserving the old world and spawn', () => {
    expect(worldConfig).toMatchObject({ x: -3072, y: -4096, width: 10240, height: 10240, maxX: 7168, maxY: 6144 });
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
    expect(desertConfig.bounds).toEqual({ x: -3072, y: 0, width: 3072, height: 4096 });
    expect(clampToWorld({ x: -4000, y: 2000 }, worldConfig, { halfWidth: 23, halfHeight: 16 }).x).toBe(-3049);
  });

  it('uses one direct desert surface and the project-local seamless derivative', () => {
    const regions = groundMapConfig.regions.filter(region => ['golden-sands-transition-dry-grass', 'golden-sands-transition-rocky-soil', 'golden-sands-core'].includes(region.id));
    expect(regions.map(region => region.id)).toEqual(['golden-sands-core']);
    expect(regions.map(region => region.surface)).toEqual(['desert-sand']);
    expect(regions.every(region => region.clipPoints === undefined && region.alpha === undefined)).toBe(true);
    expect(assetsConfig.ground['desert-ground-seamless']).toMatch(/desert_ground_seamless\.png$/);
  });

  it('maps negative positions and camera views across the full mini-map extent', () => {
    expect(worldPercent(worldConfig.x, worldConfig.width, worldConfig.x)).toBe('0%');
    expect(worldPercent(0, worldConfig.width, worldConfig.x)).toBe('30%');
    expect(worldPercent(worldConfig.maxX, worldConfig.width, worldConfig.x)).toBe('100%');
    expect(clampCameraView({ x: -2400, y: -4300, width: 1280, height: 720 }, worldConfig))
      .toEqual({ x: -2400, y: -4096, width: 1280, height: 720 });
    const markup = renderToStaticMarkup(<WorldMap lang="ru" position={{ x: -1100, y: 2050, view: { x: -1600, y: 1600, width: 1280, height: 720 } }} largeOpen={false} onOpenLarge={() => undefined} onCloseLarge={() => undefined} onOpenPanel={() => undefined} />);
    expect(markup).toContain('viewBox="-3072 -4096 10240 10240"');
    expect(markup).toContain('golden-sands-core');
    expect(markup).not.toContain('world-map-path-desert-sand');
  });

  it('connects the existing western forest road to the walkable desert core', () => {
    const path = pathsConfig.find(candidate => candidate.id === 'golden-sands-path')!;
    expect(path.points[0]).toEqual({ x: 512, y: 2050 });
    expect(path.points.at(-1)).toEqual({ x: -2800, y: 2100 });
    const obstacles = buildDesertDecorCollisions();
    const route = findPath(path.points[0], path.points.at(-1)!, obstacles, worldConfig);
    expect(route.length).toBeGreaterThan(2);
    expect(route.slice(1).every((point, index) => agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles))).toBe(true);
  });

  it('adds a static cactus editor asset with collision and round-trips negative JSON coordinates', () => {
    const cactus = worldEditorCatalog.find(asset => asset.id === 'desert-cactus-large')!;
    expect(cactus).toMatchObject({ category: 'nature', name: { ru: 'Большой кактус', en: 'Large cactus' }, allowRotation: false });
    expect(cactus.source).toEqual({ kind: 'object', key: 'desertCactusLarge' });
    const layout: EditorLayout = { version: 1, objects: [{ id: 'object-015', assetId: 'desert-cactus-large', x: -1000, y: 1800, scale: 1, rotation: 0 }] };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
    expect(editorObjectCollision(layout.objects[0])).toEqual({ x: -1052, y: 1748, width: 104, height: 52 });
  });

  it('keeps existing buildings and interaction triggers at their post-hotfix coordinates', () => {
    const locations = Object.fromEntries(worldLocationsConfig.map(location => [location.id, location]));
    expect(locations.analytics).toMatchObject({ x: 3980, y: 1790, interaction: { x: 4110, y: 1870 } });
    expect(locations.games).toMatchObject({ x: 3970, y: 1210, interaction: { x: 3970, y: 1315 } });
    expect(locations.cinema.interaction).toMatchObject({
      x: locations.cinema.x + locations.cinema.interactionOffset.x,
      y: locations.cinema.y + locations.cinema.interactionOffset.y,
    });
  });
});
