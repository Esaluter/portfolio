import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import cleanLayout from './fixtures/empty-world-layout.json';
import { assetsConfig, worldEditorAsset, worldEditorCatalog } from '../src/config';
import { groundMapConfig } from '../src/config';
import { Panel } from '../src/components/Panel';
import { WorldEditorHistory, parseEditorLayout, serializeEditorLayout, validateEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import geometrySource from '../src/game/systems/worldEditorGeometry.ts?raw';
import interactionsSource from '../src/game/systems/worldObjectInteractions.ts?raw';
import sceneSource from '../src/game/scenes/WorldFoundationScene.ts?raw';
import mapSource from '../src/components/WorldMap.tsx?raw';

const darkIds = [
  'dark-forest-bush', 'dark-forest-bush-alt', 'dark-forest-dead-tree', 'dark-forest-fallen-tree',
  'dark-forest-glowing-mushrooms', 'dark-forest-mushrooms', 'dark-forest-waterfall', 'dark-forest-portal',
  'dark-forest-ruins', 'dark-forest-stones', 'dark-forest-stones-alt', 'dark-forest-stone-circle',
  'dark-forest-tree', 'dark-forest-tree-alt', 'dark-forest-ancient-tree', 'dark-forest-stump',
] as const;
const observatoryIds = ['building-observatory-1', 'building-observatory-2', 'building-observatory-3'] as const;
const runtimePngs = {
  ...import.meta.glob('../public/assets/objects/editor/dark-forest/*.png', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../public/assets/objects/editor/observatory/*.png', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../public/assets/objects/editor/info.png', { eager: true, query: '?url', import: 'default' }),
};

describe('Sprint 027 Dark Forest, observatory, information board and cleanup', () => {
  it('registers all 20 supplied transparent PNG assets at runtime paths', () => {
    const keys = [
      'darkForestBush', 'darkForestBushAlt', 'darkForestDeadTree', 'darkForestFallenTree', 'darkForestGlowingMushrooms',
      'darkForestMushrooms', 'darkForestWaterfall', 'darkForestPortal', 'darkForestRuins', 'darkForestStones',
      'darkForestStonesAlt', 'darkForestStoneCircle', 'darkForestTree', 'darkForestTreeAlt', 'darkForestAncientTree',
      'darkForestStump', 'observatory1', 'observatory2', 'observatory3', 'informationBoard',
    ] as const;
    const urls = keys.map(key => assetsConfig.objects[key].replace(/^\//, ''));
    expect(urls).toHaveLength(20);
    expect(new Set(urls).size).toBe(20);
    expect(Object.keys(runtimePngs)).toHaveLength(20);
    urls.forEach(url => expect(Object.values(runtimePngs).some(value => String(value).includes(url.split('/').at(-1)!))).toBe(true));
  });

  it('exposes exactly sixteen Dark Forest catalog objects with safe footprint semantics', () => {
    const assets = worldEditorCatalog.filter(asset => asset.category === 'darkForest');
    expect(assets.map(asset => asset.id)).toEqual(darkIds);
    expect(assets).toHaveLength(16);
    expect(worldEditorAsset('dark-forest-bush')?.collision).toBeNull();
    expect(worldEditorAsset('dark-forest-glowing-mushrooms')?.collision).toBeNull();
    expect(worldEditorAsset('dark-forest-tree')?.collision?.width).toBeLessThan(140);
    expect(worldEditorAsset('dark-forest-ruins')?.collision).not.toBeNull();
    expect(worldEditorAsset('dark-forest-portal')?.interaction).toBeUndefined();
    expect(worldEditorAsset('dark-forest-waterfall')?.interaction).toBeUndefined();
  });

  it('routes all observatory variants to one shared interaction screen', () => {
    const assets = observatoryIds.map(id => worldEditorAsset(id)!);
    expect(assets.map(asset => asset.interaction?.panel)).toEqual(['observatory', 'observatory', 'observatory']);
    expect(new Set(assets.map(asset => asset.interaction?.labelKey))).toEqual(new Set(['interaction.observatory.enter']));
    expect(interactionsSource).toContain('Phaser.Input.Keyboard.KeyCodes.E');
    expect(interactionsSource).toContain("emitGameEvent('ui:panel'");
  });

  it('uses one reusable information-board panel for every instance', () => {
    const board = worldEditorAsset('information-board');
    expect(board?.interaction?.panel).toBe('worldInfo');
    expect(board?.interaction?.labelKey).toBe('interaction.information.open');
    expect(board?.collision).not.toBeNull();
  });

  it('renders the approved Observatory copy in Russian and English', () => {
    const ru = renderToStaticMarkup(<Panel panel="observatory" lang="ru" onClose={() => undefined} />);
    const en = renderToStaticMarkup(<Panel panel="observatory" lang="en" onClose={() => undefined} />);
    expect(ru).toContain('Добро пожаловать в обсерваторию');
    expect(ru).toContain('открытые научные данные и материалы NASA');
    expect(ru).toContain('Создано из любопытства. Посвящено Вселенной. ✨');
    expect(en).toContain('Welcome to the Observatory');
    expect(en).toContain('a virtual world meets real space exploration');
    expect(en).toContain('Born from curiosity. Dedicated to the Universe. ✨');
  });

  it('renders the full bilingual information-board copy in a scrollable lore panel', () => {
    const ru = renderToStaticMarkup(<Panel panel="worldInfo" lang="ru" onClose={() => undefined} />);
    const en = renderToStaticMarkup(<Panel panel="worldInfo" lang="en" onClose={() => undefined} />);
    expect(ru).toContain('Это не совсем обычное портфолио. Это мой собственный маленький мир.');
    expect(ru).toContain('результат совместной работы человека и ИИ');
    expect(en).toContain('This isn&#x27;t quite an ordinary portfolio.');
    expect(en).toContain('human–AI collaboration');
    expect(ru).toContain('world-info-panel');
  });

  it('removes legacy demo surfaces from the scene and world map without removing F2 systems', () => {
    ['PathRenderer', 'RiverRenderer', 'LakeRenderer', 'BridgeRenderer'].forEach(name => expect(sceneSource).not.toContain(name));
    ['pathsConfig', 'riversConfig', 'lakeConfig', 'bridgeConfig'].forEach(name => expect(mapSource).not.toContain(name));
    expect(geometrySource).not.toContain('bridgeConfig');
    expect(groundMapConfig.regions.some(region => region.id === 'east-forest-meadow')).toBe(false);
    expect(sceneSource).toContain('WorldEditorController');
    expect(sceneSource).toContain('GroundRenderer');
  });

  it('ships an empty fallback while retaining JSON v1 optional-section compatibility', () => {
    expect(cleanLayout).toEqual({ version: 1, objects: [], roads: [], waters: [] });
    const layout: EditorLayout = {
      version: 1,
      objects: [
        { id: 'object-001', assetId: 'dark-forest-tree', x: 5000, y: 3000, scale: 1, rotation: 0 },
        { id: 'object-002', assetId: 'building-observatory-3', x: 4500, y: 1200, scale: 1, rotation: 0 },
        { id: 'object-003', assetId: 'information-board', x: 4200, y: 1700, scale: 1, rotation: 0 },
      ],
      roads: [{ id: 'road-001', material: 'darkForest', width: 92, points: [{ x: 4000, y: 1500 }, { x: 5200, y: 2100 }] }],
      waters: [{ id: 'water-001', kind: 'river', width: 80, points: [{ x: 4300, y: 2200 }, { x: 5200, y: 2600 }] }],
      terrainPaint: { strokes: [] }, biomeTransitions: { strokes: [] },
      animalData: { territories: [], groups: [], behaviors: [] },
    };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
    expect(validateEditorLayout({ version: 1, objects: [] })).toEqual({ version: 1, objects: [] });
  });

  it('keeps generic placement history and never auto-places new objects', () => {
    const initial = validateEditorLayout(cleanLayout)!;
    const history = new WorldEditorHistory(initial);
    const placed: EditorLayout = { ...initial, objects: [{ id: 'object-001', assetId: 'information-board', x: 2050, y: 2050, scale: 1, rotation: 0 }] };
    history.commit(placed);
    expect(history.layout.objects[0].assetId).toBe('information-board');
    history.undo(); expect(history.layout.objects).toEqual([]);
    history.redo(); expect(history.layout.objects).toHaveLength(1);
    expect(JSON.stringify(cleanLayout)).not.toContain('building-observatory');
  });
});
