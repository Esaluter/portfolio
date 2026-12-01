import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import cleanLayout from './fixtures/empty-world-layout.json';
import { WorldMap } from '../src/components/WorldMap';
import { animalTypesConfig, assetsConfig, worldEditorAsset, worldEditorCatalog } from '../src/config';
import { parseEditorLayout, serializeEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import animalSystemSource from '../src/game/systems/AnimalBehaviorSystem.ts?raw';

const newAnimalIds = [
  'animal-bear', 'animal-black-cat', 'animal-deer', 'animal-dog', 'animal-eagle', 'animal-fox-02',
  'animal-ginger-cat', 'animal-little-raccoon', 'animal-owl', 'animal-raccoon', 'animal-scorpion',
  'animal-white-gray-cat', 'animal-wolf',
] as const;
const runtimeSheets = {
  ...import.meta.glob('../public/assets/animals/sprint029/*.png', { eager: true, query: '?url', import: 'default' }),
};

describe('Sprint 029 Animal Kingdom and Eternal Dance', () => {
  it('registers all thirteen supplied animals while preserving the original fox', () => {
    const animalAssets = worldEditorCatalog.filter(asset => asset.source.kind === 'animal');
    expect(animalAssets).toHaveLength(14);
    expect(animalAssets.map(asset => asset.id)).toEqual(['animal-fox', ...newAnimalIds]);
    newAnimalIds.forEach(id => expect(worldEditorAsset(id)?.source.kind).toBe('animal'));
    expect(Object.keys(runtimeSheets)).toHaveLength(14);
  });

  it('uses normalized complete-frame atlases with species-specific grids', () => {
    const names = ['bear', 'black_cat', 'deer', 'dog', 'eagle', 'fox_02', 'ginger_cat', 'little_raccoon', 'owl', 'raccoon', 'scorpion', 'white_gray_cat', 'wolf', 'shiva'];
    names.forEach(name => expect(Object.keys(runtimeSheets).some(path => path.endsWith(`/${name}.png`))).toBe(true));
    Object.values(animalTypesConfig).filter(config => config.kind !== 'ground' || config !== animalTypesConfig.fox)
      .forEach(config => expect(config.frame).toEqual({ width: 192, height: 192 }));
  });

  it('defines real ground animation rows and distinct five-state bird animation sets', () => {
    const groundTypes = Object.values(animalTypesConfig).filter(config => config.kind === 'ground');
    groundTypes.forEach(config => expect(Object.keys(config.animations)).toEqual(['idle', 'walk', 'run', 'sit', 'sleep']));
    (['eagle', 'owl'] as const).forEach(type => {
      expect(animalTypesConfig[type].kind).toBe('bird');
      expect(Object.keys(animalTypesConfig[type].animations)).toEqual(['perched', 'idle', 'takeoff', 'flying', 'landing']);
      expect(animalTypesConfig[type].flight?.height).toBeGreaterThan(100);
    });
  });

  it('implements airborne height, shadow and safe ground landing without a parallel NPC engine', () => {
    expect(animalSystemSource).toContain("state === 'takeoff'");
    expect(animalSystemSource).toContain("state === 'flying'");
    expect(animalSystemSource).toContain("state === 'landing'");
    expect(animalSystemSource).toContain('groundPosition.y - animal.altitude');
    expect(animalSystemSource).toContain('setVisible(animal.altitude > 2)');
    expect(animalSystemSource).toContain('isAgentWalkable');
  });

  it('keeps Shiva stationary, separate from Animals and continuously animated', () => {
    const shiva = worldEditorAsset('special-shiva');
    expect(shiva?.category).toBe('special');
    expect(shiva?.source).toMatchObject({ kind: 'animated-object', key: 'shiva', frameWidth: 192, frameHeight: 192, frameCount: 48, frameRate: 8 });
    expect(shiva?.source.kind).not.toBe('animal');
    expect(shiva?.collision).toBeNull();
    expect(assetsConfig.objects.shiva).toContain('sprint029/shiva.png');
  });

  it('round-trips multiple animals and Shiva through existing JSON without auto-populating the world', () => {
    expect(cleanLayout.objects).toEqual([]);
    const objects = [...newAnimalIds.slice(0, 3), 'special-shiva'].map((assetId, index) => ({
      id: `object-${index}`, assetId, x: 1000 + index * 120, y: 1400, scale: 1 + index * 0.1, rotation: 0,
    }));
    const layout: EditorLayout = { version: 1, objects, animalData: { territories: [], groups: [], behaviors: [] } };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
  });

  it('does not expose animals or Shiva as map markers or navigation locations', () => {
    const layout = { objects: [...newAnimalIds, 'special-shiva'].map((assetId, index) => ({ id: `placed-${index}`, assetId, x: 500 + index * 100, y: 800 })) };
    const markup = renderToStaticMarkup(<WorldMap
      lang="en" position={{ x: 0, y: 0, view: { x: 0, y: 0, width: 1000, height: 800 } }} layout={layout}
      largeOpen onOpenLarge={() => undefined} onCloseLarge={() => undefined} onOpenPanel={() => undefined}
    />);
    expect(markup).not.toContain('world-map-marker');
  });
});
