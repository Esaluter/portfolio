import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  assetsConfig,
  groundBiomeAt,
  groundMapConfig,
  surfaceTypesConfig,
  worldConfig,
} from '../src/config';
import { WorldMap } from '../src/components/WorldMap';
import approvedLayout from './fixtures/empty-world-layout.json';
import { roadStyle } from '../src/game/systems/worldEditorGeometry';
import { parseEditorLayout, serializeEditorLayout, validateEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';
import groundRendererSource from '../src/game/systems/GroundRenderer.ts?raw';

describe('Sprint 023 world expansion', () => {
  it('extends only east and south while preserving the origin, spawn, and old edges', () => {
    expect(worldConfig).toMatchObject({
      x: -3072, y: -4096, width: 10240, height: 10240,
      maxX: 7168, maxY: 6144, spawn: { x: 2050, y: 2050 },
    });
    expect(worldConfig.navigation.walkablePolygons[0]).toEqual([
      { x: -3071, y: -4095 }, { x: 7167, y: -4095 },
      { x: 7167, y: 6143 }, { x: -3071, y: 6143 },
    ]);
  });

  it('covers the expanded world with all five deterministic biomes', () => {
    expect(groundBiomeAt({ x: 2000, y: -2200 })).toBe('northern-snow');
    expect(groundBiomeAt({ x: -2000, y: 2000 })).toBe('golden-sands');
    expect(groundBiomeAt({ x: 2000, y: 2000 })).toBe('green-region');
    expect(groundBiomeAt({ x: 6500, y: 2000 })).toBe('dark-forest');
    expect(groundBiomeAt({ x: 2000, y: 5600 })).toBe('southern-jungle');
    for (let y = worldConfig.y + 64; y < worldConfig.maxY; y += 256) {
      for (let x = worldConfig.x + 64; x < worldConfig.maxX; x += 256) expect(groundBiomeAt({ x, y }), `${x},${y}`).not.toBeNull();
    }
  });

  it('uses irregular deterministic masks for every new biome boundary', () => {
    const ids = [
      'northern-dark-forest-transition', 'green-dark-forest-transition', 'desert-green-transition',
      'southern-desert-transition', 'southern-forest-transition', 'southern-dark-forest-transition',
    ];
    for (const id of ids) {
      const points = groundMapConfig.regions.find(region => region.id === id)?.clipPoints ?? [];
      expect(points.length, id).toBeGreaterThan(7);
      expect(new Set(points.map(point => point.x)).size, `${id}:x`).toBeGreaterThan(3);
      expect(new Set(points.map(point => point.y)).size, `${id}:y`).toBeGreaterThan(3);
    }
  });

  it('loads both biome grounds as static repeating TileSprites with world-aligned texture coordinates', () => {
    expect(surfaceTypesConfig.jungle).toMatchObject({ baseTexture: 'jungle-ground', renderMode: 'tile-sprite' });
    expect(surfaceTypesConfig['dark-forest']).toMatchObject({ baseTexture: 'dark-forest-ground', renderMode: 'tile-sprite' });
    expect(assetsConfig.ground['jungle-ground']).toMatch(/assets\/biomes\/jungle\/jungle_ground\.png$/);
    expect(assetsConfig.ground['dark-forest-ground']).toMatch(/assets\/biomes\/dark-forest\/dark_forest_ground\.png$/);
    expect(groundRendererSource).toContain('.setTilePosition(region.x, region.y)');
    expect(groundRendererSource).not.toContain('update(');
  });

  it('adds bilingual Jungle and Dark Forest roads to the existing JSON v1 workflow', () => {
    expect(panelSource).toContain("ru: 'Дорога джунглей', en: 'Jungle Road'");
    expect(panelSource).toContain("ru: 'Дорога дремучего леса', en: 'Dark Forest Road'");
    expect(assetsConfig.editorMaterials.jungle).toMatch(/road-jungle\.png$/);
    expect(assetsConfig.editorMaterials.darkForest).toMatch(/road-dark-forest\.png$/);
    expect(roadStyle('jungle')).toEqual({ fill: 0x79502f, edge: 0x31542a });
    expect(roadStyle('darkForest')).toEqual({ fill: 0x5c402d, edge: 0x20351f });
    const layout: EditorLayout = {
      version: 1,
      objects: [],
      roads: [
        { id: 'road-jungle', material: 'jungle', width: 100, points: [{ x: 5000, y: 5000 }, { x: 6500, y: 5700 }] },
        { id: 'road-dark', material: 'darkForest', width: 84, points: [{ x: 5600, y: 500 }, { x: 6900, y: 3500 }] },
      ],
      waters: [],
    };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
  });

  it('ships a clean v1 fallback and renders all five biomes on both maps', () => {
    const validatedLayout = validateEditorLayout(approvedLayout);
    expect(validatedLayout).toEqual(approvedLayout);
    if (!validatedLayout) throw new Error('Approved layout must remain valid');
    expect(approvedLayout.objects).toHaveLength(0);
    expect(approvedLayout.roads).toHaveLength(0);
    expect(approvedLayout.waters).toHaveLength(0);
    const markup = renderToStaticMarkup(<WorldMap
      lang="en"
      position={{ x: 2050, y: 2050, view: { x: 1500, y: 1500, width: 1280, height: 720 } }}
      largeOpen
      onOpenLarge={() => undefined}
      onCloseLarge={() => undefined}
      onOpenPanel={() => undefined}
      layout={validatedLayout}
    />);
    expect(markup).toContain('viewBox="-3072 -4096 10240 10240"');
    for (const className of ['world-map-snow', 'world-map-desert', 'world-map-ground', 'world-map-dark-forest', 'world-map-jungle']) expect(markup).toContain(className);
  });
});
