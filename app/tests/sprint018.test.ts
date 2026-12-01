import { describe, expect, it } from 'vitest';
import { groundMapConfig, quickNavigationForLayout, worldEditorCatalog } from '../src/config';
import {
  editorObjectInteraction,
  emptyEditorLayout,
  firstEditorObject,
  validateEditorLayout,
  WorldEditorHistory,
  type EditorLayout,
  type EditorObject,
} from '../src/game/systems/worldEditorModel';
import approvedLayoutSource from './fixtures/empty-world-layout.json?raw';
import sceneSource from '../src/game/scenes/WorldFoundationScene.ts?raw';

const object = (id: string, assetId: EditorObject['assetId'], x: number, y: number): EditorObject => ({
  id, assetId, x, y, scale: 1, rotation: 0,
});

describe('Sprint 018 World Editor 2.0', () => {
  it('loads the approved layout and no longer creates static placed-object renderers', () => {
    const approved = validateEditorLayout(JSON.parse(approvedLayoutSource));
    expect(approved).not.toBeNull();
    expect(approved!.objects).toHaveLength(0);
    expect(sceneSource).not.toContain('new VegetationRenderer');
    expect(sceneSource).not.toContain('new WorldLocationsRenderer');
    expect(sceneSource).not.toContain('new QuarterGroundRenderer');
    expect(sceneSource).not.toContain('new DesertRenderer');
  });

  it('removes both transition materials and their masks while preserving grass and sand regions', () => {
    expect(groundMapConfig.regions.some(region => region.id.includes('transition-dry-grass'))).toBe(false);
    expect(groundMapConfig.regions.some(region => region.id.includes('transition-rocky-soil'))).toBe(false);
    const sand = groundMapConfig.regions.find(region => region.id === 'golden-sands-core');
    expect(sand?.surface).toBe('desert-sand');
    expect(sand?.clipPoints).toBeUndefined();
    expect(groundMapConfig.regions.find(region => region.id === 'expanded-forest-ground')?.surface).toBe('grass');
  });

  it('offers every requested category and three independently sizeable tiled surfaces', () => {
    expect(new Set(worldEditorCatalog.map(asset => asset.category))).toEqual(new Set(['nature', 'snow', 'jungle', 'darkForest', 'animals', 'special', 'buildings', 'games', 'decorations', 'surfaces']));
    const surfaces = worldEditorCatalog.filter(asset => asset.category === 'surfaces');
    expect(surfaces.map(asset => asset.id)).toEqual(['surface-gravel', 'surface-asphalt', 'surface-pavers']);
    expect(surfaces.every(asset => asset.source.kind === 'surface' && 'defaultSize' in asset && Boolean(asset.defaultSize?.width && asset.defaultSize?.height))).toBe(true);
  });

  it('validates independent surface dimensions and preserves them through JSON data', () => {
    const layout = validateEditorLayout({ version: 1, objects: [{ ...object('surface-1', 'surface-gravel', 1000, 900), width: 900, height: 360 }] });
    expect(layout?.objects[0]).toMatchObject({ width: 900, height: 360 });
    expect(validateEditorLayout({ version: 1, objects: [{ ...object('surface-1', 'surface-gravel', 1000, 900), width: 10, height: 360 }] })).toBeNull();
  });

  it('keeps duplicate interactive instances independent and chooses the first JSON instance for travel', () => {
    const first = object('cinema-a', 'building-cinema', 100, 500);
    const second = object('cinema-b', 'building-cinema', 900, 700);
    const layout: EditorLayout = { version: 1, objects: [first, second] };
    expect(editorObjectInteraction(first)?.id).not.toBe(editorObjectInteraction(second)?.id);
    expect(firstEditorObject(layout, 'building-cinema')?.id).toBe('cinema-a');
    expect(quickNavigationForLayout(layout).find(destination => destination.id === 'cinema')?.point).toEqual({ x: 100, y: 595 });
  });

  it('disables location travel when no instance exists', () => {
    expect(quickNavigationForLayout(emptyEditorLayout()).map(destination => destination.id)).toEqual(['start']);
  });

  it('supports undo after clearing every object', () => {
    const initial: EditorLayout = { version: 1, objects: [object('tree-1', 'tree-deciduous', 1000, 1000)] };
    const history = new WorldEditorHistory(initial);
    history.commit(emptyEditorLayout());
    expect(history.layout.objects).toHaveLength(0);
    expect(history.undo()).toEqual(initial);
  });
});
