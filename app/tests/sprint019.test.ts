import { describe, expect, it } from 'vitest';
import { worldEditorAsset } from '../src/config';
import approvedLayout from './fixtures/empty-world-layout.json';
import {
  editorLakeCollisions,
  editorRiverCollisions,
  pointInEditorPolygon,
  roadStyle,
  selectedRoadAt,
  selectedWaterAt,
  smoothOpenPoints,
} from '../src/game/systems/worldEditorGeometry';
import {
  editorRoads,
  editorWaters,
  parseEditorLayout,
  validateEditorLayout,
  type EditorRoad,
  type EditorWater,
} from '../src/game/systems/worldEditorModel';

describe('Sprint 019 World Builder roads, water and animated assets', () => {
  it('registers the supplied bench PNG and exact eight-frame lamp strip', () => {
    expect(worldEditorAsset('street-bench')?.source).toEqual({ kind: 'object', key: 'worldBench' });
    expect(worldEditorAsset('street-lamp')?.source).toEqual({
      kind: 'animated-object', key: 'worldLampAnimated', frameWidth: 192, frameHeight: 720, frameCount: 8, frameRate: 6,
    });
  });

  it('accepts old Sprint 018 JSON without mutating its shape', () => {
    const old = parseEditorLayout('{"version":1,"objects":[]}');
    expect(old).toEqual({ version: 1, objects: [] });
    expect(editorRoads(old!)).toEqual([]);
    expect(editorWaters(old!)).toEqual([]);
  });

  it('rejects malformed and unknown data instead of silently discarding it', () => {
    expect(validateEditorLayout({ version: 1, objects: [], surprise: true })).toBeNull();
    expect(validateEditorLayout({ version: 1, objects: [], roads: [{ id: 'road-001', material: 'mud', width: 80, points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }] })).toBeNull();
    expect(validateEditorLayout({ version: 1, objects: [], waters: [{ id: 'water-001', kind: 'lake', width: 80, points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }] })).toBeNull();
  });

  it('supports all four road materials and smooth hit selection', () => {
    expect(['dirt', 'gravel', 'asphalt', 'pavers'].map(material => roadStyle(material as EditorRoad['material']))).toHaveLength(4);
    const road: EditorRoad = { id: 'road-001', material: 'pavers', width: 64, points: [{ x: 100, y: 100 }, { x: 300, y: 180 }, { x: 500, y: 100 }] };
    expect(smoothOpenPoints(road.points).length).toBeGreaterThan(road.points.length);
    expect(selectedRoadAt({ x: 300, y: 180 }, [road])?.id).toBe(road.id);
  });

  it('selects both river curves and lake interiors', () => {
    const river: EditorWater = { id: 'water-river', kind: 'river', width: 100, points: [{ x: 100, y: 100 }, { x: 500, y: 100 }] };
    const lake: EditorWater = { id: 'water-lake', kind: 'lake', width: 80, points: [{ x: 700, y: 100 }, { x: 900, y: 100 }, { x: 900, y: 300 }, { x: 700, y: 300 }] };
    expect(selectedWaterAt({ x: 300, y: 110 }, [river, lake])?.id).toBe(river.id);
    expect(selectedWaterAt({ x: 800, y: 200 }, [river, lake])?.id).toBe(lake.id);
    expect(pointInEditorPolygon({ x: 800, y: 200 }, lake.points)).toBe(true);
  });

  it('builds static collision bands for rivers and lakes', () => {
    const river: EditorWater = { id: 'water-river', kind: 'river', width: 120, points: [{ x: 100, y: 600 }, { x: 700, y: 600 }] };
    const lake: EditorWater = { id: 'water-lake', kind: 'lake', width: 80, points: [{ x: 900, y: 500 }, { x: 1300, y: 500 }, { x: 1300, y: 900 }, { x: 900, y: 900 }] };
    expect(editorRiverCollisions(river).some(rect => rect.x <= 350 && rect.x + rect.width >= 350 && rect.y <= 600 && rect.y + rect.height >= 600)).toBe(true);
    expect(editorLakeCollisions(lake).some(rect => rect.x <= 1100 && rect.x + rect.width >= 1100 && rect.y <= 700 && rect.y + rect.height >= 700)).toBe(true);
  });

  it('does not cut an invisible legacy bridge passage from new editor water', () => {
    const y = 1500;
    const river: EditorWater = { id: 'water-continuous', kind: 'river', width: 180, points: [{ x: 3000, y }, { x: 3800, y }] };
    const collisions = editorRiverCollisions(river);
    const center = { x: 3400, y };
    expect(collisions.some(rect => center.x > rect.x && center.x < rect.x + rect.width && center.y > rect.y && center.y < rect.y + rect.height)).toBe(true);
  });

  it('ships a valid explicit approved layout for deterministic production startup', () => {
    expect(validateEditorLayout(approvedLayout)).not.toBeNull();
    expect(approvedLayout.objects).toHaveLength(0);
    expect(approvedLayout.roads).toHaveLength(0);
    expect(approvedLayout.waters).toHaveLength(0);
  });
});
