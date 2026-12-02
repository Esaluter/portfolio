import { describe, expect, it } from 'vitest';
import approvedLayout from './fixtures/empty-world-layout.json';
import { animalTypesConfig, assetsConfig, worldEditorCatalog } from '../src/config';
import { animalFlipXForDirection } from '../src/game/systems/animalDirection';
import { parseEditorLayout, serializeEditorLayout, validateEditorLayout } from '../src/game/systems/worldEditorModel';
import controllerSource from '../src/game/systems/WorldEditorController.ts?raw';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';

const jungleIds = [
  'jungle-monstera', 'jungle-tropical-flowers', 'jungle-fallen-tree', 'jungle-giant-fern',
  'jungle-mossy-boulder', 'jungle-mountain', 'jungle-karst-mountain', 'jungle-mushrooms',
  'jungle-pond', 'jungle-ceiba', 'jungle-palm', 'jungle-banyan', 'jungle-vines', 'jungle-ancient-ruins',
] as const;

describe('Sprint 025 jungle assets and animals foundation', () => {
  it('registers all fourteen bilingual Jungle assets in their own category', () => {
    const assets = jungleIds.map(id => worldEditorCatalog.find(asset => asset.id === id));
    expect(assets).toHaveLength(14);
    expect(assets.every(asset => asset?.category === 'jungle' && asset.source.kind === 'object')).toBe(true);
    expect(assets.every(asset => Boolean(asset?.name.ru && asset.name.en && asset.baseScale))).toBe(true);
    expect(panelSource).toContain("jungle: { ru: 'Джунгли', en: 'Jungle' }");
  });

  it('ships every Jungle runtime copy and keeps differentiated scales and footprints', () => {
    const paths = jungleIds.map(id => {
      const asset = worldEditorCatalog.find(candidate => candidate.id === id)!;
      if (asset.source.kind !== 'object') throw new Error(`Unexpected source for ${id}`);
      return assetsConfig.objects[asset.source.key].replace(/^.*assets\//, 'public/assets/');
    });
    expect(paths.every(path => path.startsWith('public/assets/objects/editor/jungle/') && path.endsWith('.png'))).toBe(true);
    const jungle = jungleIds.map(id => worldEditorCatalog.find(asset => asset.id === id)!);
    expect(new Set(jungle.map(asset => asset.baseScale)).size).toBeGreaterThan(8);
    expect(worldEditorCatalog.find(asset => asset.id === 'jungle-ceiba')?.collision).not.toBeNull();
    expect(worldEditorCatalog.find(asset => asset.id === 'jungle-monstera')?.collision).toBeNull();
    expect(worldEditorCatalog.find(asset => asset.id === 'jungle-pond')?.collision).toBeNull();
  });

  it('keeps Fox under the expanded Animals category', () => {
    const fox = worldEditorCatalog.find(asset => asset.id === 'animal-fox');
    expect(fox).toMatchObject({ name: { ru: 'Лисичка', en: 'Fox' }, category: 'animals', source: { kind: 'animal', type: 'fox' } });
    expect(worldEditorCatalog.filter(asset => asset.category === 'animals')).toHaveLength(14);
    expect(panelSource).toContain("animals: { ru: 'Животные', en: 'Animals' }");
  });

  it('uses five cleaned irregular-source animation strips with verified frame counts', () => {
    expect(animalTypesConfig.fox).toMatchObject({ frame: { width: 220, height: 150 }, defaultAnimation: 'idle' });
    expect(Object.fromEntries(Object.entries(animalTypesConfig.fox.animations).map(([key, value]) => [key, value.frameCount])))
      .toEqual({ idle: 7, walk: 8, run: 8, sit: 6, sleep: 7 });
    expect(assetsConfig.animals).toMatchObject({
      'fox-idle': '/portfolio/assets/animals/fox/fox-idle.png',
      'fox-walk': '/portfolio/assets/animals/fox/fox-walk.png',
      'fox-run': '/portfolio/assets/animals/fox/fox-run.png',
      'fox-sit': '/portfolio/assets/animals/fox/fox-sit.png',
      'fox-sleep': '/portfolio/assets/animals/fox/fox-sleep.png',
    });
  });

  it('flips left with setFlipX semantics and preserves the last direction while stopped', () => {
    expect(animalFlipXForDirection(-1, false)).toBe(true);
    expect(animalFlipXForDirection(1, true)).toBe(false);
    expect(animalFlipXForDirection(0, true)).toBe(true);
    expect(animalFlipXForDirection(0, false)).toBe(false);
    expect(controllerSource).toContain('setAnimalDirection(sprite, 1)');
  });

  it('round-trips Jungle and Fox through JSON v1 while preserving legacy paint sections', () => {
    const layout = validateEditorLayout({
      version: 1,
      objects: [
        { id: 'object-901', assetId: 'jungle-ceiba', x: 5000, y: 5200, scale: 1.2, rotation: 0 },
        { id: 'object-902', assetId: 'animal-fox', x: 2100, y: 2100, scale: 1, rotation: 0 },
      ],
      roads: [], waters: [],
      terrainPaint: { strokes: [{ material: 'jungle', tool: 'paint', size: 120, softness: 0.5, intensity: 0.4, points: [{ x: 100, y: 100 }] }] },
      biomeTransitions: { strokes: [{ pair: 'grass-dark-forest', tool: 'paint', size: 120, softness: 0.5, intensity: 0.4, points: [{ x: 200, y: 200 }] }] },
    });
    expect(layout).not.toBeNull();
    expect(parseEditorLayout(serializeEditorLayout(layout!))).toEqual(layout);
  });

  it('does not auto-place new assets or change the approved world layout', () => {
    const approved = validateEditorLayout(approvedLayout)!;
    expect(approved.objects.some(object => [...jungleIds, 'animal-fox'].includes(object.assetId as typeof jungleIds[number]))).toBe(false);
    expect(approved.objects).toHaveLength(0);
    expect(approved.roads).toHaveLength(0);
    expect(approved.waters).toHaveLength(0);
  });
});
