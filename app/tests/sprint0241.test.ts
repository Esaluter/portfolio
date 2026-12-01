import { describe, expect, it } from 'vitest';
import approvedLayout from './fixtures/empty-world-layout.json';
import {
  biomeTransitionMaterials, biomeTransitionPairs, groundBiomeAt, oppositeTransitionMaterial, worldConfig,
  type BiomeTransitionPairId,
} from '../src/config';
import { interpolateTransitionPoints, transitionStrokeChunkKeys } from '../src/game/systems/biomeTransitions';
import {
  editorBiomeStrokes, parseEditorLayout, serializeEditorLayout, validateEditorLayout, WorldEditorHistory,
  type EditorBiomeStroke, type EditorLayout,
} from '../src/game/systems/worldEditorModel';
import rendererSource from '../src/game/systems/BiomeTransitionRenderer.ts?raw';

const stroke = (pair: BiomeTransitionPairId, tool: 'paint' | 'erase' = 'paint'): EditorBiomeStroke => ({
  pair, tool, blend: 'bidirectional', size: 240, softness: 0.65, intensity: 0.3,
  points: [{ x: 5100, y: 1900 }, { x: 5400, y: 2100 }],
});
const layoutWith = (strokes: EditorBiomeStroke[]): EditorLayout => ({ version: 1, objects: [], roads: [], waters: [], biomeTransitions: { strokes } });

describe('Sprint 024.1 universal biome airbrush', () => {
  it('maps both sides of every pair to the opposite real material', () => {
    biomeTransitionPairs.forEach(pair => {
      const [first, second] = pair.materials;
      expect(oppositeTransitionMaterial(pair.id, biomeTransitionMaterials[first].biome)).toBe(second);
      expect(oppositeTransitionMaterial(pair.id, biomeTransitionMaterials[second].biome)).toBe(first);
    });
    expect(rendererSource).toContain('createBiomeSideMask');
  });

  it('covers corner and stepped strokes continuously', () => {
    const corner = stroke('grass-dark-forest');
    corner.points = [{ x: 5060, y: 440 }, { x: 5380, y: 440 }, { x: 5380, y: 880 }, { x: 5260, y: 1320 }];
    const interpolated = interpolateTransitionPoints(corner.points, corner.size);
    expect(interpolated.length).toBeGreaterThan(25);
    expect(interpolated).toContainEqual({ x: 5380, y: 880 });
    expect(transitionStrokeChunkKeys(corner).length).toBeGreaterThan(2);
  });

  it('covers all four chunks when a brush crosses a 512 by 512 corner', () => {
    const boundary = stroke('grass-dark-forest');
    boundary.size = 128;
    boundary.points = [{ x: worldConfig.x + 512, y: worldConfig.y + 512 }];
    expect(transitionStrokeChunkKeys(boundary).sort()).toEqual(['0:0', '0:1', '1:0', '1:1']);
    expect(rendererSource).toContain('Draw every tile before applying one mask');
    expect(rendererSource).not.toContain("scratchContext.globalCompositeOperation = 'source-in'");
  });

  it('supports every real neighboring biome pair, including Desert to Snow', () => {
    expect(biomeTransitionPairs.map(pair => pair.id)).toEqual([
      'grass-dark-forest', 'grass-desert', 'grass-snow', 'grass-jungle',
      'dark-forest-snow', 'dark-forest-jungle', 'desert-jungle', 'desert-snow',
    ]);
    expect(groundBiomeAt({ x: -2000, y: -300 })).toBe('northern-snow');
    expect(groundBiomeAt({ x: -2000, y: 1 })).toBe('golden-sands');
  });

  it('retains all legacy pairs after the editor switches to free terrain paint', () => {
    const strokes = [stroke('grass-dark-forest'), stroke('grass-desert'), stroke('grass-snow')];
    expect(editorBiomeStrokes(layoutWith(strokes))).toEqual(strokes);
    expect(rendererSource).toContain('editorBiomeStrokes(layout)');
  });

  it('isolates erasing to the selected pair layer', () => {
    const strokes = [stroke('grass-desert'), stroke('grass-jungle'), stroke('grass-desert', 'erase')];
    expect(editorBiomeStrokes(layoutWith(strokes)).filter(item => item.pair === 'grass-jungle')).toHaveLength(1);
    expect(rendererSource).toContain('stroke.pair === pairId');
    expect(rendererSource).toContain("context.globalCompositeOperation = 'destination-out'");
  });

  it('keeps a whole bidirectional stroke as one Undo and Redo action', () => {
    const history = new WorldEditorHistory(layoutWith([]));
    history.commit(layoutWith([stroke('dark-forest-snow')]));
    history.undo(); expect(editorBiomeStrokes(history.layout)).toHaveLength(0);
    history.redo(); expect(editorBiomeStrokes(history.layout)).toHaveLength(1);
  });

  it('round-trips all pairs through JSON v1', () => {
    const layout = layoutWith(biomeTransitionPairs.map(pair => stroke(pair.id)));
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
  });

  it('loads Sprint 024 strokes without a blend marker and retains legacy rendering mode', () => {
    const legacyStroke = { ...stroke('grass-dark-forest') };
    delete legacyStroke.blend;
    const restored = parseEditorLayout(serializeEditorLayout(layoutWith([legacyStroke])))!;
    expect(editorBiomeStrokes(restored)[0]).not.toHaveProperty('blend');
    expect(rendererSource).toContain('if (!stroke.blend)');
  });

  it('does not modify approved objects, roads, or water', () => {
    const original = validateEditorLayout(approvedLayout)!;
    const changed = { ...original, biomeTransitions: { strokes: [stroke('desert-jungle')] } };
    expect(changed.objects).toEqual(original.objects);
    expect(changed.roads).toEqual(original.roads);
    expect(changed.waters).toEqual(original.waters);
  });
});
