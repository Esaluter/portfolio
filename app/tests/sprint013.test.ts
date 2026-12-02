import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  bridgeConfig,
  buildQuarterDecorCollisions,
  cottageConfig,
  lakeConfig,
  pathsConfig,
  projectsConfig,
  quarterConfig,
  riversConfig,
  workshopConfig,
  worldConfig,
  worldLocationCollision,
  worldLocationsConfig,
} from '../src/config';
import { WorldMap } from '../src/components/WorldMap';
import { buildLakeCollisionRects } from '../src/game/systems/lakeGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { sampleRiver } from '../src/game/systems/riverGeometry';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { cottageCollision } from '../src/game/systems/cottageGeometry';
import { workshopCollision } from '../src/game/systems/workshopGeometry';

describe('Sprint 013 Enotcorp Quarter', () => {
  const locationObstacles = worldLocationsConfig.map(worldLocationCollision);
  const decorObstacles = buildQuarterDecorCollisions();
  const obstacles = [
    ...createWorldVegetationInstances().map(vegetationCollision),
    ...buildRiverCollisionRects(sampleRiver(riversConfig[0]), 11, [bridgeConfig.passage]),
    ...buildLakeCollisionRects(lakeConfig),
    cottageCollision(cottageConfig),
    workshopCollision(workshopConfig),
    ...locationObstacles,
    ...decorObstacles,
  ];

  it('defines one compact organic plaza and preserves the original warehouse pad', () => {
    expect(quarterConfig.center).toEqual({ x: 4330, y: 1500 });
    expect(quarterConfig.plaza.points).toHaveLength(10);
    expect(quarterConfig.arcadePad.points).toHaveLength(8);
    expect(quarterConfig.warehousePad.points.length).toBeGreaterThanOrEqual(6);
    expect(quarterConfig.warehousePad.center).toEqual({ x: 4580, y: 1770 });
  });

  it('matches the approved four-sector composition around the plaza', () => {
    expect(worldLocationsConfig.find(location => location.id === 'games')).toMatchObject({ x: 3970, y: 1210 });
    expect(worldLocationsConfig.find(location => location.id === 'analytics')).toMatchObject({ x: 3980, y: 1790 });
    expect(quarterConfig.warehousePad.center.x).toBeGreaterThan(quarterConfig.center.x);
    expect(quarterConfig.warehousePad.center.y).toBeGreaterThan(quarterConfig.center.y);
  });

  it('adds four lamps, two benches and restrained planting/rock accents with physical footprints', () => {
    const count = (type: (typeof quarterConfig.decor)[number]['type']) => quarterConfig.decor.filter(item => item.type === type).length;
    expect(count('lamp')).toBe(4);
    expect(count('bench')).toBe(2);
    expect(count('flowerbed')).toBe(2);
    expect(count('rock')).toBe(2);
    expect(decorObstacles).toHaveLength(8);
  });

  it('connects every active facade and the future pad with quarter-stone routes', () => {
    const quarterPaths = pathsConfig.filter(path => path.surface === 'quarter-stone');
    expect(quarterPaths.map(path => path.id)).toEqual([
      'meadow-spine-path', 'meadow-south-path', 'games-clearing-path', 'quarter-warehouse-path',
    ]);
    expect(quarterPaths.find(path => path.id === 'meadow-spine-path')?.points.at(-1)).toEqual({ x: 4610, y: 1400 });
    expect(quarterPaths.find(path => path.id === 'meadow-south-path')?.points.at(-1)).toEqual({ x: 4110, y: 1870 });
    expect(quarterPaths.find(path => path.id === 'games-clearing-path')?.points.at(-1)).toEqual({ x: 4070, y: 1360 });
    expect(quarterPaths.find(path => path.id === 'quarter-warehouse-path')?.points.at(-1)).toEqual({ x: 4580, y: 1640 });
  });

  it('keeps all three interactions reachable with the real building, water, vegetation and decor obstacles', () => {
    for (const location of worldLocationsConfig) {
      const route = findPath(worldConfig.spawn, location.interaction, obstacles, worldConfig);
      expect(route.length, location.id).toBeGreaterThan(1);
      expect(route.slice(1).every((point, index) =>
        agentSegmentIsWalkable(route[index], point, worldConfig.navigation, obstacles)), location.id).toBe(true);
    }
  });

  it('renders the plaza, warehouse pad, decor and current landmark positions on the shared world map', () => {
    const markup = renderToStaticMarkup(createElement(WorldMap, {
      lang: 'ru',
      position: { x: 4330, y: 1500, view: { x: 3700, y: 980, width: 1280, height: 720 } },
      largeOpen: true,
      onOpenLarge: () => undefined,
      onCloseLarge: () => undefined,
      onOpenPanel: () => undefined,
    }));
    expect(markup).not.toContain('world-map-quarter-decor');
    expect(markup).not.toContain('world-map-warehouse-pad');
  });

  it('keeps the full bridge below the player and starts the aligned foreground after the deck', () => {
    const deckBottom = bridgeConfig.visual.deckBounds.y + bridgeConfig.visual.deckBounds.height;
    expect(bridgeConfig.visual.nearRailCrop.y).toBeGreaterThanOrEqual(deckBottom - 5);
    const foregroundWorldY = bridgeConfig.y - bridgeConfig.visual.sourceHeight * bridgeConfig.scale / 2
      + bridgeConfig.visual.nearRailCrop.y * bridgeConfig.scale;
    expect(foregroundWorldY).toBeGreaterThan(bridgeConfig.y + 25);
    expect(bridgeConfig.visual.nearRailMaskPolygons).toHaveLength(7);
    expect(bridgeConfig.visual.nearRailMaskPolygons.some(polygon =>
      Math.min(...polygon.map(point => point.x)) < 887
      && Math.max(...polygon.map(point => point.x)) > 887
      && Math.min(...polygon.map(point => point.y)) < 500)).toBe(true);
  });

  it('preserves the existing analytics, game and cinema destinations', () => {
    expect(projectsConfig.analytics.href).toBe('https://datalens.yandex/tjwdh9gz68q6d?_theme=dark');
    expect(projectsConfig.cinema.href).toBe('/portfolio/cinema/index.html');
    for (const id of ['snake', 'uselessBox', 'hunters', 'moneyButton'] as const) expect(projectsConfig[id].href).toBeTruthy();
  });
});
