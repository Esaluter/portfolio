import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  bridgeConfig,
  cottageConfig,
  lakeConfig,
  pathsConfig,
  projectsConfig,
  riversConfig,
  workshopConfig,
  worldConfig,
  worldLocationCollision,
  worldLocationsConfig,
  worldMapLandmarks,
} from '../src/config';
import { Panel } from '../src/components/Panel';
import { WorldMap } from '../src/components/WorldMap';
import { clampCameraView, isEditableTarget, pointsToSvg, worldMapKeyAction, worldPercent } from '../src/components/worldMapGeometry';
import { cottageCollision } from '../src/game/systems/cottageGeometry';
import { buildLakeCollisionRects } from '../src/game/systems/lakeGeometry';
import { agentSegmentIsWalkable, findPath } from '../src/game/systems/pathfinding';
import { samplePath } from '../src/game/systems/pathGeometry';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { sampleRiver } from '../src/game/systems/riverGeometry';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { workshopCollision } from '../src/game/systems/workshopGeometry';
import { translate } from '../src/i18n/translations';

describe('Sprint 012 navigation and populated meadow', () => {
  const locationObstacles = worldLocationsConfig.map(worldLocationCollision);
  const obstacles = [
    ...createWorldVegetationInstances().map(vegetationCollision),
    ...buildRiverCollisionRects(sampleRiver(riversConfig[0]), 11, [bridgeConfig.passage]),
    ...buildLakeCollisionRects(lakeConfig),
    cottageCollision(cottageConfig),
    workshopCollision(workshopConfig),
    ...locationObstacles,
  ];

  it('derives map geometry and proportional coordinates from live world configs', () => {
    expect(pointsToSvg(riversConfig[0].points)).toContain('3400,512');
    expect(pointsToSvg(lakeConfig.points).split(' ')).toHaveLength(lakeConfig.points.length);
    expect(worldPercent(worldConfig.x + worldConfig.width / 2, worldConfig.width, worldConfig.x)).toBe('50%');
    expect(worldPercent(worldConfig.y, worldConfig.height, worldConfig.y)).toBe('0%');
    expect(worldPercent(worldConfig.maxY, worldConfig.height, worldConfig.y)).toBe('100%');
    expect(clampCameraView({ x: -2000, y: 4000, width: 9000, height: 900 }, worldConfig))
      .toEqual({ x: -2000, y: 4000, width: 9000, height: 900 });
  });

  it('supports physical M on every keyboard layout, Escape and editable-field guards', () => {
    expect(worldMapKeyAction('KeyM', 'm')).toBe('toggle');
    expect(worldMapKeyAction('KeyM', 'ь')).toBe('toggle');
    expect(worldMapKeyAction('KeyM', 'M', true)).toBeNull();
    expect(worldMapKeyAction('Escape', 'Escape')).toBe('close');
    expect(worldMapKeyAction('Escape', 'Escape', false, true)).toBe('close');
    expect(worldMapKeyAction('KeyM', 'm', false, true)).toBeNull();
    const input = document.createElement('input');
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const child = document.createElement('span');
    editable.append(child);
    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(child)).toBe(true);
  });

  it('renders the full map, live camera rectangle and landmarks without the retired demo bridge', () => {
    const markup = renderToStaticMarkup(<WorldMap
      lang="ru"
      position={{ x: 2048, y: 2048, view: { x: 1500, y: 1400, width: 1280, height: 720 } }}
      largeOpen
      onOpenLarge={() => undefined}
      onCloseLarge={() => undefined}
      onOpenPanel={() => undefined}
    />);
    expect(markup).toContain('viewBox="-3072 -4096 10240 10240"');
    expect(markup).toContain('world-map-camera');
    expect(markup).not.toContain('world-map-bridge');
    for (const landmark of worldMapLandmarks) expect(markup).toContain(translate('ru', landmark.titleKey));
  });

  it('keeps the Sprint 012 locations and allows later configured locations with existing transparent assets and E interactions', () => {
    expect(worldLocationsConfig.slice(0, 3).map(location => location.id)).toEqual(['analytics', 'games', 'cinema']);
    expect(new Set(worldLocationsConfig.map(location => location.texture)).size).toBe(worldLocationsConfig.length);
    expect(worldLocationsConfig.slice(0, 3).every(location => location.interaction.radius >= 100)).toBe(true);
    expect(worldLocationsConfig.slice(0, 3).map(location => location.panel)).toEqual(['analytics', 'games', 'cinema']);
    for (const location of worldLocationsConfig) {
      expect(translate('ru', location.titleKey)).not.toBe(location.titleKey);
      expect(translate('en', location.descriptionKey)).not.toBe(location.descriptionKey);
    }
  });

  it('keeps every new foundation off water and roads while preserving a reachable entrance', () => {
    const river = sampleRiver(riversConfig[0]);
    const roadSamples = pathsConfig.flatMap(samplePath);
    for (const [index, location] of worldLocationsConfig.entries()) {
      const collision = locationObstacles[index];
      expect(buildLakeCollisionRects(lakeConfig).some(rect => rect.x < collision.x + collision.width && rect.x + rect.width > collision.x && rect.y < collision.y + collision.height && rect.y + rect.height > collision.y)).toBe(false);
      expect(buildRiverCollisionRects(river).some(rect => rect.x < collision.x + collision.width && rect.x + rect.width > collision.x && rect.y < collision.y + collision.height && rect.y + rect.height > collision.y)).toBe(false);
      expect(roadSamples.some(sample => sample.x > collision.x && sample.x < collision.x + collision.width && sample.y > collision.y && sample.y < collision.y + collision.height), location.id).toBe(false);
      const route = findPath(worldConfig.spawn, location.interaction, obstacles, worldConfig);
      expect(route.length, location.id).toBeGreaterThan(1);
      expect(route.slice(1).every((point, routeIndex) => agentSegmentIsWalkable(route[routeIndex], point, worldConfig.navigation, obstacles)), location.id).toBe(true);
    }
  });

  it('reuses the real analytics URL, cinema media library and coherent Festival Hollow game set', () => {
    expect(projectsConfig.analytics.href).toBe('https://datalens.yandex/tjwdh9gz68q6d?_theme=dark');
    expect(projectsConfig.cinema.href).toBe('/portfolio/cinema/index.html');
    const analytics = renderToStaticMarkup(<Panel panel="analytics" lang="ru" onClose={() => undefined} />);
    const cinema = renderToStaticMarkup(<Panel panel="cinema" lang="en" onClose={() => undefined} />);
    const games = renderToStaticMarkup(<Panel panel="games" lang="ru" onClose={() => undefined} />);
    expect(analytics).toContain('datalens.yandex');
    expect(cinema).toContain('/portfolio/cinema/index.html?lang=en');
    for (const id of ['snake', 'uselessBox', 'hunters', 'moneyButton'] as const) {
      expect(games).toContain(translate('ru', projectsConfig[id].titleKey));
      expect(games).toContain(projectsConfig[id].href!);
    }
  });
});
