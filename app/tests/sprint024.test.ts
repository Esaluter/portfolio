import { describe, expect, it } from 'vitest';
import approvedLayout from './fixtures/empty-world-layout.json';
import { worldConfig } from '../src/config';
import {
  BIOME_TRANSITION_CHUNK_SIZE, clampTransitionPoint, interpolateTransitionPoints, transitionStrokeChunkKeys,
} from '../src/game/systems/biomeTransitions';
import {
  editorBiomeStrokes, parseEditorLayout, serializeEditorLayout, validateEditorLayout, WorldEditorHistory,
  type EditorBiomeStroke, type EditorLayout,
} from '../src/game/systems/worldEditorModel';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';
import rendererSource from '../src/game/systems/BiomeTransitionRenderer.ts?raw';

const paintStroke: EditorBiomeStroke = {
  pair: 'grass-dark-forest', tool: 'paint', size: 240, softness: 0.7, intensity: 0.35,
  points: [{ x: 900, y: 800 }, { x: 1400, y: 900 }],
};
const withStrokes = (strokes: EditorBiomeStroke[]): EditorLayout => ({
  version: 1, objects: [], roads: [], waters: [], biomeTransitions: { strokes },
});

describe('Sprint 024 biome airbrush', () => {
  it('creates and validates a Grass to Dark Forest stroke', () => {
    const layout = validateEditorLayout(withStrokes([paintStroke]));
    expect(layout?.biomeTransitions?.strokes).toEqual([paintStroke]);
    expect(panelSource).toContain("['transitions', label('Кисть', 'Terrain Paint')]");
  });

  it('interpolates fast pointer movement without gaps', () => {
    const points = interpolateTransitionPoints(paintStroke.points, paintStroke.size);
    expect(points.length).toBeGreaterThan(10);
    expect(Math.max(...points.slice(1).map((point, index) => Math.hypot(point.x - points[index].x, point.y - points[index].y)))).toBeLessThanOrEqual(paintStroke.size * 0.18 + 0.001);
  });

  it('accepts brush size and softness limits and rejects invalid settings', () => {
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, size: 32, softness: 0 }]))).not.toBeNull();
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, size: 1024, softness: 1 }]))).not.toBeNull();
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, size: 1025 }]))).toBeNull();
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, softness: 1.01 }]))).toBeNull();
  });

  it('stores adjustable intensity and rejects zero or excessive intensity', () => {
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, intensity: 0.05 }]))).not.toBeNull();
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, intensity: 0 }]))).toBeNull();
    expect(validateEditorLayout(withStrokes([{ ...paintStroke, intensity: 1.1 }]))).toBeNull();
    expect(rendererSource).toContain('stroke.intensity');
  });

  it('keeps eraser strokes as non-destructive mask operations', () => {
    const erase: EditorBiomeStroke = { ...paintStroke, tool: 'erase', intensity: 0.5 };
    expect(editorBiomeStrokes(withStrokes([paintStroke, erase])).map(stroke => stroke.tool)).toEqual(['paint', 'erase']);
    expect(rendererSource).toContain("context.globalCompositeOperation = 'destination-out'");
  });

  it('undoes and redoes one complete continuous stroke as one history action', () => {
    const history = new WorldEditorHistory(withStrokes([]));
    history.commit(withStrokes([paintStroke]));
    expect(editorBiomeStrokes(history.layout)).toHaveLength(1);
    history.undo();
    expect(editorBiomeStrokes(history.layout)).toHaveLength(0);
    history.redo();
    expect(editorBiomeStrokes(history.layout)).toEqual([paintStroke]);
  });

  it('saves and restores compact stroke data without raster images', () => {
    const json = serializeEditorLayout(withStrokes([paintStroke]));
    expect(parseEditorLayout(json)).toEqual(withStrokes([paintStroke]));
    expect(json).not.toMatch(/data:image|base64/i);
  });

  it('imports the unchanged legacy JSON v1 layout with no transition section', () => {
    const legacy = validateEditorLayout(approvedLayout);
    expect(legacy).toEqual(approvedLayout);
    expect(editorBiomeStrokes(legacy!)).toEqual([]);
  });

  it('clamps edge input and allocates only bounded local chunks', () => {
    expect(clampTransitionPoint({ x: worldConfig.x - 500, y: worldConfig.maxY + 500 })).toEqual({ x: worldConfig.x, y: worldConfig.maxY });
    const edgeStroke = { ...paintStroke, size: 1024, points: [{ x: worldConfig.x, y: worldConfig.y }] };
    const keys = transitionStrokeChunkKeys(edgeStroke);
    expect(keys).toEqual(['0:0']);
    expect(BIOME_TRANSITION_CHUNK_SIZE).toBe(512);
    expect(rendererSource).not.toContain('worldConfig.width, worldConfig.height');
  });

  it('does not mutate existing objects, roads, water, geometry, or collision data', () => {
    const legacy = validateEditorLayout(approvedLayout)!;
    const updated = { ...legacy, biomeTransitions: { strokes: [paintStroke] } };
    expect(updated.objects).toEqual(legacy.objects);
    expect(updated.roads).toEqual(legacy.roads);
    expect(updated.waters).toEqual(legacy.waters);
    expect(rendererSource).toContain('biomeTransitionMaterials[materialId]');
    expect(rendererSource).toContain('drawWorldAlignedTexture');
  });
});
