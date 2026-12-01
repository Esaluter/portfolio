import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  bridgeConfig,
  buildDesertDecorCollisions,
  buildQuarterDecorCollisions,
  cottageConfig,
  lakeConfig,
  projectsConfig,
  quickNavigationDestinations,
  riversConfig,
  workshopConfig,
  worldConfig,
  worldLocationCollision,
  worldLocationsConfig,
} from '../src/config';
import { Panel } from '../src/components/Panel';
import { QuickNavigationPanel } from '../src/components/QuickNavigationPanel';
import { WelcomeDialog } from '../src/components/WelcomeDialog';
import { cottageCollision } from '../src/game/systems/cottageGeometry';
import { buildLakeCollisionRects } from '../src/game/systems/lakeGeometry';
import { isAgentWalkable } from '../src/game/systems/pathfinding';
import { buildRiverCollisionRects } from '../src/game/systems/riverCollision';
import { sampleRiver } from '../src/game/systems/riverGeometry';
import { createWorldVegetationInstances } from '../src/game/systems/vegetationPlacement';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';
import { workshopCollision } from '../src/game/systems/workshopGeometry';
import sceneSource from '../src/game/scenes/WorldFoundationScene.ts?raw';
import mobileSource from '../src/components/MobileNotice.tsx?raw';

describe('Sprint 017 release UX and remaining content migration', () => {
  const obstacles = [
    ...createWorldVegetationInstances().map(vegetationCollision),
    ...buildDesertDecorCollisions(),
    ...buildRiverCollisionRects(sampleRiver(riversConfig[0]), 11, [bridgeConfig.passage]),
    ...buildLakeCollisionRects(lakeConfig),
    cottageCollision(cottageConfig),
    workshopCollision(workshopConfig),
    ...worldLocationsConfig.map(worldLocationCollision),
    ...buildQuarterDecorCollisions(),
  ];

  it('represents every original Portfolio 1.0 location in the unified world or a world-accessible group', () => {
    expect(Object.keys(projectsConfig)).toEqual(expect.arrayContaining([
      'analytics', 'about', 'cinema', 'snake', 'github', 'warehouse', 'uselessBox', 'contacts', 'laboratory',
    ]));
    expect(worldLocationsConfig.map(location => location.id)).toEqual(['analytics', 'games', 'cinema', 'github', 'warehouse']);
    expect(projectsConfig.github.href).toBe('https://github.com/Esaluter');
    expect(projectsConfig.warehouse.href).toMatch(/legacy\/warehouse-simulator\/index\.html$/);
  });

  it('places GitHub and Warehouse on safe reachable foundations with direct E panels', () => {
    const github = worldLocationsConfig.find(location => location.id === 'github')!;
    const warehouse = worldLocationsConfig.find(location => location.id === 'warehouse')!;
    expect(github).toMatchObject({ texture: 'githubTerminal', panel: 'github' });
    expect(warehouse).toMatchObject({ texture: 'warehouseTerminal', panel: 'warehouse' });
    expect(isAgentWalkable(github.interaction, worldConfig.navigation, obstacles)).toBe(true);
    expect(isAgentWalkable(warehouse.interaction, worldConfig.navigation, obstacles)).toBe(true);
    expect(renderToStaticMarkup(<Panel panel="github" lang="en" onClose={() => undefined} />)).toContain('github.com/Esaluter');
    expect(renderToStaticMarkup(<Panel panel="warehouse" lang="ru" onClose={() => undefined} />)).toContain('legacy/warehouse-simulator/index.html?lang=ru');
  });

  it('renders a concise bilingual welcome with only implemented controls', () => {
    const ru = renderToStaticMarkup(<WelcomeDialog lang="ru" onClose={() => undefined} />);
    const en = renderToStaticMarkup(<WelcomeDialog lang="en" onClose={() => undefined} />);
    for (const token of ['WASD', 'Shift', 'M', 'Исследовать мир']) expect(ru).toContain(token);
    for (const token of ['WASD', 'Shift', 'World Map', 'Explore the World']) expect(en).toContain(token);
  });

  it('derives quick travel from live locations and keeps every arrival outside collisions', () => {
    expect(quickNavigationDestinations.map(destination => destination.id)).toEqual([
      'start', 'cottage', 'workshop', 'analytics', 'games', 'cinema', 'github', 'warehouse',
    ]);
    expect(quickNavigationDestinations[0].point).toBe(worldConfig.spawn);
    for (const destination of quickNavigationDestinations) {
      expect(isAgentWalkable(destination.point, worldConfig.navigation, obstacles), destination.id).toBe(true);
    }
    const markup = renderToStaticMarkup(<QuickNavigationPanel lang="ru" onTravel={() => undefined} onClose={() => undefined} />);
    expect(markup).toContain('🏠 На старт');
    expect(markup).toContain('Warehouse Simulator');
    expect(sceneSource).toContain("onGameEvent('game:teleport'");
    expect(sceneSource).toContain('nearestWalkable(target');
  });

  it('keeps the mobile message dismissible, localized and non-blocking', () => {
    expect(mobileSource).toContain("matchMedia('(max-width: 760px), (pointer: coarse)')");
    expect(mobileSource).toContain('mobile.close');
    expect(mobileSource).not.toContain('aria-modal');
  });
});
