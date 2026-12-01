import { describe, expect, it } from 'vitest';
import approvedLayout from './fixtures/empty-world-layout.json';
import { biomeTransitionMaterials, worldConfig } from '../src/config';
import {
  BIOME_TRANSITION_CHUNK_SIZE, brushFalloffAlpha, interpolateTransitionPoints, transitionStrokeChunkKeys,
} from '../src/game/systems/biomeTransitions';
import {
  editorTerrainStrokes, parseEditorLayout, serializeEditorLayout, validateEditorLayout, WorldEditorHistory,
  type EditorBiomeStroke, type EditorLayout, type EditorTerrainMaterial, type EditorTerrainStroke,
} from '../src/game/systems/worldEditorModel';
import controllerSource from '../src/game/systems/WorldEditorController.ts?raw';
import legacyRendererSource from '../src/game/systems/BiomeTransitionRenderer.ts?raw';
import rendererSource from '../src/game/systems/TerrainPaintRenderer.ts?raw';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';

const terrainStroke = (material: EditorTerrainMaterial, tool: 'paint' | 'erase' = 'paint'): EditorTerrainStroke => ({
  material, tool, size: 240, softness: 0.7, intensity: 0.35,
  points: [{ x: 700, y: 800 }, { x: 1300, y: 900 }],
});
const withTerrain = (strokes: EditorTerrainStroke[]): EditorLayout => ({
  version: 1, objects: [], roads: [], waters: [], terrainPaint: { strokes },
});

describe('Sprint 024.2 free terrain painter', () => {
  it('offers all five real game materials in one tool', () => {
    expect(Object.keys(biomeTransitionMaterials)).toEqual(['grass', 'desert', 'snow', 'jungle', 'dark-forest']);
    Object.values(biomeTransitionMaterials).forEach(material => expect(material.texture).toBeTruthy());
    expect(panelSource).toContain("label('Кисть', 'Terrain Paint')");
    expect(panelSource).toContain('terrainMaterials.map');
  });

  it('stores unrestricted strokes without source-biome or adjacency fields', () => {
    const layout = validateEditorLayout(withTerrain([terrainStroke('snow')]))!;
    expect(editorTerrainStrokes(layout)[0]).toEqual(terrainStroke('snow'));
    expect(rendererSource).not.toContain('groundBiomeAt');
    expect(rendererSource).not.toContain('biomeTransitionPair');
  });

  it('interpolates a fast continuous drag without gaps', () => {
    const points = interpolateTransitionPoints([{ x: -2000, y: -1000 }, { x: 2000, y: 2000 }], 160);
    expect(points.length).toBeGreaterThan(100);
    expect(Math.max(...points.slice(1).map((point, index) => Math.hypot(point.x - points[index].x, point.y - points[index].y)))).toBeLessThanOrEqual(28.801);
  });

  it('covers every touched chunk across a 512px corner', () => {
    const stroke = terrainStroke('desert'); stroke.size = 128;
    stroke.points = [{ x: worldConfig.x + 512, y: worldConfig.y + 512 }];
    expect(transitionStrokeChunkKeys(stroke).sort()).toEqual(['0:0', '0:1', '1:0', '1:1']);
    expect(BIOME_TRANSITION_CHUNK_SIZE).toBe(512);
  });

  it('preserves chronological source-over layering for different materials', () => {
    const strokes = [terrainStroke('grass'), terrainStroke('snow'), terrainStroke('jungle')];
    expect(editorTerrainStrokes(withTerrain(strokes)).map(stroke => stroke.material)).toEqual(['grass', 'snow', 'jungle']);
    expect(rendererSource).toContain("output.globalCompositeOperation = 'source-over'");
    expect(rendererSource).toContain('relevant.forEach(stroke =>');
  });

  it('keeps softness and intensity inside a circular falloff', () => {
    expect(brushFalloffAlpha(0, 200, 0.7, 0.4)).toBe(0.4);
    expect(brushFalloffAlpha(99, 200, 0.7, 0.4)).toBeGreaterThan(0);
    expect(brushFalloffAlpha(100, 200, 0.7, 0.4)).toBe(0);
    expect(brushFalloffAlpha(150, 200, 0.7, 0.4)).toBe(0);
  });

  it('uses alpha-only destination-out erasing and restores the lower surface', () => {
    const layout = withTerrain([terrainStroke('snow'), terrainStroke('snow', 'erase')]);
    expect(editorTerrainStrokes(layout).map(stroke => stroke.tool)).toEqual(['paint', 'erase']);
    expect(rendererSource).toContain("output.globalCompositeOperation = 'destination-out'");
  });

  it('undoes and redoes alternating materials one drag at a time', () => {
    const history = new WorldEditorHistory(withTerrain([terrainStroke('grass')]));
    history.commit(withTerrain([terrainStroke('grass'), terrainStroke('desert')]));
    history.undo(); expect(editorTerrainStrokes(history.layout)).toHaveLength(1);
    history.redo(); expect(editorTerrainStrokes(history.layout).map(stroke => stroke.material)).toEqual(['grass', 'desert']);
  });

  it('round-trips terrainPaint while accepting Sprint 024 and 024.1 legacy strokes', () => {
    const legacy: EditorBiomeStroke = {
      pair: 'grass-dark-forest', tool: 'paint', size: 200, softness: 0.5, intensity: 0.3,
      points: [{ x: 1000, y: 1000 }],
    };
    const bidirectional: EditorBiomeStroke = { ...legacy, blend: 'bidirectional' };
    const layout: EditorLayout = { ...withTerrain([terrainStroke('jungle')]), biomeTransitions: { strokes: [legacy, bidirectional] } };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
    expect(legacyRendererSource).toContain('if (!stroke.blend)');
  });

  it('isolates texture pixels to a freshly cleared brush mask', () => {
    expect(rendererSource).toContain("maskContext.clearRect(0, 0, width, height)");
    expect(rendererSource).toContain("paintedContext.globalCompositeOperation = 'destination-in'");
    expect(rendererSource).not.toContain("globalCompositeOperation = 'source-in'");
    expect(rendererSource).toContain('paintedContext.drawImage(brushMask, 0, 0)');
  });

  it('updates only changed chunks and does not allocate a world-sized canvas', () => {
    expect(rendererSource).toContain('affectedKeys.forEach');
    expect(rendererSource).toContain('strokes.slice(commonPrefix)');
    expect(rendererSource).not.toContain('worldConfig.width, worldConfig.height');
    const many = Array.from({ length: 500 }, (_, index) => ({ ...terrainStroke('dark-forest'), points: [{ x: -3000 + index * 10, y: -3900 + index * 8 }] }));
    expect(validateEditorLayout(withTerrain(many))).not.toBeNull();
  });

  it('preserves approved objects, roads, water, and keeps paint separate from clear-world', () => {
    const approved = validateEditorLayout(approvedLayout)!;
    const painted = { ...approved, terrainPaint: { strokes: [terrainStroke('grass')] } };
    expect(painted.objects).toEqual(approved.objects);
    expect(painted.roads).toEqual(approved.roads);
    expect(painted.waters).toEqual(approved.waters);
    expect(controllerSource).toContain('layout.terrainPaint ? { terrainPaint: layout.terrainPaint }');
  });
});
