import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { assetsConfig, worldEditorCatalog } from '../src/config';
import { WorldLoadingScreen } from '../src/components/WorldLoadingScreen';
import { validateEditorLayout } from '../src/game/systems/worldEditorModel';
import approvedLayout from './fixtures/empty-world-layout.json';
import controllerSource from '../src/game/systems/WorldEditorController.ts?raw';
import sceneSource from '../src/game/scenes/WorldFoundationScene.ts?raw';

const desertIds = [
  'desert-bush', 'desert-cactus-flowering', 'desert-cactus-cluster', 'desert-cactus-round',
  'desert-cactus-monument', 'desert-pots', 'desert-bones', 'desert-rock-large',
  'desert-rock-medium', 'desert-tree-canopy', 'desert-tree-dead', 'desert-tree-wide',
] as const;

describe('Sprint 020 world visual polish', () => {
  it('renders real startup stages with a safe retry on failure', () => {
    const loading = renderToStaticMarkup(<WorldLoadingScreen state={{ stage: 'assets', progress: 0.5 }} onRetry={() => undefined} />);
    const failed = renderToStaticMarkup(<WorldLoadingScreen state={{ stage: 'error', progress: 0 }} onRetry={() => undefined} />);
    expect(loading).toContain('ЕНОТКОРП'); expect(loading).toContain('Загружаем основу мира');
    expect(failed).toContain('Повторить загрузку');
    expect(sceneSource).toContain("this.game.events.emit('world-ready')");
    expect(sceneSource).toContain('if (!this.player || !this.cursors || !this.wasd || !this.shiftKey) return;');
  });

  it('uses chunked CanvasPattern surfaces and never restores the unstable Mesh path', () => {
    expect(controllerSource).toContain("context.createPattern(source, 'repeat')");
    expect(controllerSource).toContain("context.lineJoin = 'round'");
    expect(controllerSource).toContain('MATERIAL_CHUNK_SIZE = 1024');
    expect(controllerSource).toContain('MATERIAL_CHUNK_BLEED = 2');
    expect(controllerSource).toContain('MAX_UNIFIED_SURFACE_PIXELS = 8_388_608');
    expect(controllerSource).toContain('boundsWidth * boundsHeight <= MAX_UNIFIED_SURFACE_PIXELS');
    expect(controllerSource).toContain('if (unified) tiles.push');
    expect(controllerSource).toContain('pattern?.setTransform(new DOMMatrix().translate(-originX, -originY))');
    expect(controllerSource).toContain('point.x - originX');
    expect(controllerSource).toContain('texture.setFilter(Phaser.Textures.FilterMode.NEAREST)');
    expect(controllerSource).toContain('SURFACE_EDGE_DEPTH_OFFSET = -0.1');
    expect(controllerSource).toContain('setDepth(ROAD_DEPTH + SURFACE_EDGE_DEPTH_OFFSET)');
    expect(controllerSource).toContain('setDepth(WATER_DEPTH + SURFACE_EDGE_DEPTH_OFFSET)');
    expect(controllerSource).not.toContain('setDepth(ROAD_DEPTH + 0.1)');
    expect(controllerSource).not.toContain('setDepth(WATER_DEPTH + 0.1)');
    expect(controllerSource).not.toContain('add.mesh');
  });

  it('registers all prepared road and water materials', () => {
    expect(Object.keys(assetsConfig.editorMaterials)).toEqual(['dirt', 'gravel', 'asphalt', 'pavers', 'snow', 'jungle', 'darkForest', 'water']);
    expect(Object.values(assetsConfig.editorMaterials).every(path => path.includes('assets/world-editor/materials/'))).toBe(true);
  });

  it('adds all twelve prepared desert decorations to the existing object catalog', () => {
    const assets = desertIds.map(id => worldEditorCatalog.find(asset => asset.id === id));
    expect(assets.every(asset => asset?.source.kind === 'object')).toBe(true);
    expect(assets.every(asset => Boolean(asset?.name.ru && asset.name.en && asset.baseScale))).toBe(true);
  });

  it('round-trips a new desert object without placing any in the approved layout', () => {
    const layout = validateEditorLayout({ version: 1, objects: [{ id: 'object-999', assetId: 'desert-bones', x: -1500, y: 1700, scale: 1, rotation: 0 }] });
    expect(layout?.objects[0].assetId).toBe('desert-bones');
    const approved = validateEditorLayout(approvedLayout)!;
    expect(approved.objects.some(object => desertIds.includes(object.assetId as typeof desertIds[number]))).toBe(false);
  });
});
