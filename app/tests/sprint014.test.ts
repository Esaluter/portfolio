import { describe, expect, it } from 'vitest';
import { worldConfig, worldEditorCatalog } from '../src/config';
import { performanceCheckpoint, readPerformanceDiagnosticFlags } from '../src/game/systems/performanceDiagnostics';
import {
  editorObjectCollision,
  editorDraggedPosition,
  editorPlacementValid,
  editorScreenToWorld,
  isWorldEditorAvailable,
  nextEditorObjectId,
  parseEditorLayout,
  serializeEditorLayout,
  validateEditorLayout,
  WorldEditorHistory,
  type EditorLayout,
  type EditorObject,
} from '../src/game/systems/worldEditorModel';
import { waterBoundsVisible } from '../src/game/systems/waterMaterial';

const tree: EditorObject = { id: 'object-001', assetId: 'tree-deciduous', x: 1000, y: 1000, scale: 1, rotation: 0 };

describe('Sprint 014 performance rescue and World Editor Lite', () => {
  it('keeps performance diagnostics development-only and labels required checkpoints', () => {
    expect(readPerformanceDiagnosticFlags('?perf=1').enabled).toBe(import.meta.env.DEV);
    expect(performanceCheckpoint({ x: 1500, y: 1250 })).toBe('cottage');
    expect(performanceCheckpoint({ x: 3435, y: 1510 })).toBe('bridge');
    expect(performanceCheckpoint({ x: 4330, y: 1500 })).toBe('quarter');
    expect(performanceCheckpoint({ x: 4330, y: 1500 }, true)).toBe('editor');
  });

  it('culls water layers only when their bounds are outside the expanded camera view', () => {
    const water = { x: 3200, y: 500, width: 500, height: 2400 };
    expect(waterBoundsVisible(water, { x: 1000, y: 1000, width: 1000, height: 700 })).toBe(false);
    expect(waterBoundsVisible(water, { x: 2800, y: 1000, width: 1000, height: 700 })).toBe(true);
  });

  it('defines a stable configurable catalog with trees, shrubs, street furniture and stones', () => {
    expect(new Set(worldEditorCatalog.map(asset => asset.id)).size).toBe(worldEditorCatalog.length);
    expect(new Set(worldEditorCatalog.map(asset => asset.category))).toEqual(new Set(['nature', 'snow', 'jungle', 'darkForest', 'animals', 'special', 'buildings', 'games', 'decorations', 'surfaces']));
    expect(worldEditorCatalog.every(asset => asset.baseScale > 0 && asset.hitRadius > 0)).toBe(true);
    expect(worldEditorCatalog.filter(asset => asset.category === 'decorations').map(asset => asset.id)).toContain('street-lamp');
  });

  it('validates, serializes and restores versioned JSON without unknown or duplicate objects', () => {
    const layout: EditorLayout = { version: 1, objects: [tree] };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
    expect(validateEditorLayout({ version: 1, objects: [{ ...tree, assetId: 'unknown' }] })).toBeNull();
    expect(validateEditorLayout({ version: 1, objects: [tree, tree] })).toBeNull();
    expect(validateEditorLayout({ version: 1, objects: [{ ...tree, x: 9000 }] })).toBeNull();
  });

  it('produces stable IDs and supports undo/redo around placement, drag and deletion snapshots', () => {
    const history = new WorldEditorHistory();
    expect(nextEditorObjectId([])).toBe('object-001');
    history.commit({ version: 1, objects: [tree] });
    history.commit({ version: 1, objects: [{ ...tree, x: 1200, y: 1300 }] });
    expect(history.undo().objects[0]).toMatchObject({ x: 1000, y: 1000 });
    expect(history.redo().objects[0]).toMatchObject({ x: 1200, y: 1300 });
    history.commit({ version: 1, objects: [] });
    expect(history.layout.objects).toHaveLength(0);
  });

  it('derives scaled physical footprints and rejects placement on obstacles or outside the world', () => {
    expect(editorObjectCollision(tree)).toEqual({ x: 981, y: 985, width: 38, height: 30 });
    expect(editorPlacementValid(tree, [{ x: 950, y: 950, width: 100, height: 100 }])).toBe(false);
    expect(editorPlacementValid({ ...tree, x: 1400 }, [{ x: 950, y: 950, width: 100, height: 100 }])).toBe(true);
    expect(editorPlacementValid({ ...tree, x: worldConfig.x - 1 }, [])).toBe(false);
  });

  it('converts pointer coordinates through camera scroll and zoom for placement and drag', () => {
    expect(editorScreenToWorld({ x: 500, y: 300 }, { x: 0, y: 0, worldView: { x: 1200, y: 800 }, zoom: 0.5 }))
      .toEqual({ x: 2200, y: 1400 });
    expect(editorScreenToWorld({ x: 260, y: 170 }, { x: 60, y: 20, worldView: { x: 400, y: 500 }, zoom: 2 }))
      .toEqual({ x: 500, y: 575 });
    expect(editorDraggedPosition({ x: 900, y: 700 }, { x: 24, y: -86 })).toEqual({ x: 924, y: 614 });
  });

  it('makes editor activation impossible when the development flag is false', () => {
    expect(isWorldEditorAvailable(false)).toBe(false);
    expect(isWorldEditorAvailable(true)).toBe(true);
  });
});
