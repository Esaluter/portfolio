import { describe, expect, it } from 'vitest';
import { assetsConfig, worldEditorCatalog } from '../src/config';
import approvedLayout from './fixtures/empty-world-layout.json';
import { roadStyle } from '../src/game/systems/worldEditorGeometry';
import { parseEditorLayout, validateEditorLayout } from '../src/game/systems/worldEditorModel';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';
import mapSource from '../src/components/WorldMap.tsx?raw';

const snowIds = [
  'snow-kailash', 'snow-mountain-1', 'snow-mountain-2', 'snow-mountain-3',
  'snow-bush', 'snow-drift', 'snow-ice', 'snow-pine', 'snow-rock-large',
  'snow-rocks-group', 'snow-stone', 'snow-tree', 'snow-tree-young',
] as const;

describe('Sprint 022 winter world assets', () => {
  it('registers all thirteen bilingual winter objects in the dedicated Snow category', () => {
    const assets = snowIds.map(id => worldEditorCatalog.find(asset => asset.id === id));
    expect(assets).toHaveLength(13);
    expect(assets.every(asset => asset?.category === 'snow' && asset.source.kind === 'object')).toBe(true);
    expect(assets.every(asset => Boolean(asset?.name.ru && asset.name.en && asset.allowRotation))).toBe(true);
    expect(panelSource).toContain("snow: { ru: 'Зима', en: 'Snow' }");
  });

  it('keeps collisions on mountains, rocks, and tree trunks while decorative snow stays non-blocking', () => {
    for (const id of ['snow-kailash', 'snow-mountain-1', 'snow-mountain-2', 'snow-mountain-3', 'snow-rock-large', 'snow-rocks-group', 'snow-stone', 'snow-pine', 'snow-tree', 'snow-tree-young']) {
      expect(worldEditorCatalog.find(asset => asset.id === id)?.collision).not.toBeNull();
    }
    for (const id of ['snow-bush', 'snow-drift', 'snow-ice']) expect(worldEditorCatalog.find(asset => asset.id === id)?.collision).toBeNull();
  });

  it('round-trips winter objects and Snow Road through unchanged JSON v1', () => {
    const layout = validateEditorLayout({
      version: 1,
      objects: [{ id: 'object-snow', assetId: 'snow-kailash', x: -2000, y: -3000, scale: 0.8, rotation: 0.2 }],
      roads: [{ id: 'road-snow', material: 'snow', width: 96, points: [{ x: -2500, y: -3500 }, { x: 1000, y: -2500 }] }],
      waters: [],
    });
    expect(layout?.version).toBe(1);
    expect(parseEditorLayout(JSON.stringify(layout))).toEqual(layout);
    expect(layout?.roads?.[0].material).toBe('snow');
    expect(roadStyle('snow')).toEqual({ fill: 0xaeb5b7, edge: 0xe5eef1 });
  });

  it('loads a repeated snow-road material without adding objects or Kailash navigation to the approved layout', () => {
    expect(assetsConfig.editorMaterials.snow).toMatch(/road-snow\.png$/);
    const approved = validateEditorLayout(approvedLayout)!;
    expect(approved.objects.some(object => snowIds.includes(object.assetId as typeof snowIds[number]))).toBe(false);
    expect(approved.roads?.some(road => road.material === 'snow')).toBe(false);
  });

  it('keeps the large map and its markers in the same responsive map container', () => {
    expect(mapSource).toContain('<div className="world-map-main">');
    expect(mapSource).toContain('<MapViewport position={position} landmarks={landmarks} layout={layout} large />');
    expect(mapSource).toContain('className={`world-map-marker');
  });
});
