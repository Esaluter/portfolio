import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  bridgeConfig,
  pathsConfig,
  riversConfig,
  surfaceTypesConfig,
  worldConfig,
  worldLocationsConfig,
} from '../src/config';
import { agentSegmentIsWalkable } from '../src/game/systems/pathfinding';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { sampleRiver } from '../src/game/systems/riverGeometry';
import { translate } from '../src/i18n/translations';
import { WorldMap } from '../src/components/WorldMap';

describe('Sprint 012.1 hotfix and world layout', () => {
  const river = sampleRiver(riversConfig[0]);
  const solidRiver = buildRiverCollisionRects(river);
  const bridgedRiver = buildRiverCollisionRects(river, 11, [bridgeConfig.passage]);

  it('uses a transparent one-pixel mini-map camera frame and a 1.5px large-map frame', () => {
    const markup = renderToStaticMarkup(createElement(WorldMap, {
      lang: 'ru',
      position: { x: 2048, y: 2048, view: { x: 1500, y: 1400, width: 1280, height: 720 } },
      largeOpen: true,
      onOpenLarge: () => undefined,
      onCloseLarge: () => undefined,
      onOpenPanel: () => undefined,
    }));
    expect(markup).toContain('fill="none"');
    expect(markup).toContain('stroke="rgba(255,255,255,.72)"');
    expect(markup).toContain('stroke-width="1"');
    expect(markup).toContain('stroke-width="1.5"');
    expect(markup).toContain('vector-effect="non-scaling-stroke"');
  });

  it('uses measured bridge alpha bounds and a deck-sized physical passage', () => {
    expect(bridgeConfig.visual).toMatchObject({
      sourceWidth: 1774,
      sourceHeight: 887,
      alphaBounds: { x: 34, y: 180, width: 1721, height: 561 },
    });
    expect(bridgeConfig.passage).toEqual({ x: 3260, y: 1458, width: 350, height: 104 });
  });

  it('opens north, center and south deck lanes while keeping nearby river water solid', () => {
    const startX = bridgeConfig.passage.x - 70;
    const goalX = bridgeConfig.passage.x + bridgeConfig.passage.width + 70;
    for (const y of [1488, 1510, 1532]) {
      const start = { x: startX, y };
      const goal = { x: goalX, y };
      expect(agentSegmentIsWalkable(start, goal, worldConfig.navigation, solidRiver), `solid:${y}`).toBe(false);
      expect(agentSegmentIsWalkable(start, goal, worldConfig.navigation, bridgedRiver), `bridge:${y}`).toBe(true);
    }
    for (const y of [1440, 1580]) {
      expect(agentSegmentIsWalkable({ x: startX, y }, { x: goalX, y }, worldConfig.navigation, bridgedRiver), `water:${y}`).toBe(false);
    }
  });

  it('moves games north and gives it one obvious southern approach', () => {
    const games = worldLocationsConfig.find(location => location.id === 'games')!;
    const approach = pathsConfig.find(path => path.id === 'games-clearing-path')!;
    expect(games).toMatchObject({ x: 3970, y: 1210, scale: 0.56 });
    expect(games.interaction).toMatchObject({ x: 3970, y: 1315 });
    expect(approach.points.at(-1)).toEqual({ x: 4070, y: 1360 });
    expect(translate('ru', games.interaction.labelKey)).toBe('Открыть игры');
  });

  it('enlarges cinema by 1.4–1.6x and routes visitors to its southern facade', () => {
    const cinema = worldLocationsConfig.find(location => location.id === 'cinema')!;
    expect(cinema).toMatchObject({ scale: 1.1 });
    expect(cinema.scale / 0.76).toBeGreaterThanOrEqual(1.4);
    expect(cinema.scale / 0.76).toBeLessThanOrEqual(1.6);
    expect(cinema.interaction).toMatchObject({ x: cinema.x, y: cinema.y + 95 });
    expect(translate('ru', cinema.interaction.labelKey)).toBe('Войти в кинотеатр');
  });

  it('keeps the meadow distinct but closer to the base forest tone', () => {
    const meadow = surfaceTypesConfig['forest-meadow'];
    expect(meadow.tint).toBe(0xc3d2ac);
    expect(meadow.tint).not.toBe(surfaceTypesConfig.grass.tint);
    expect(Math.max(...meadow.variants.map(variant => variant.overlayAlpha))).toBeLessThanOrEqual(0.02);
  });
});
