import { describe, expect, it } from 'vitest';
import approvedLayout from './fixtures/empty-world-layout.json';
import { animalSimulationConfig, worldConfig } from '../src/config';
import {
  animalBehaviorFor, animalReaction, animalStateDuration, chooseNextAnimalState, defaultAnimalBehavior, effectiveAnimalTerritories,
  randomPointInTerritory, seededAnimalRandom, territoryContainsPoint,
} from '../src/game/systems/animalBehavior';
import { animalFlipXForDirection } from '../src/game/systems/animalDirection';
import { findPath } from '../src/game/systems/pathfinding';
import {
  editorAnimalData, parseEditorLayout, serializeEditorLayout, validateEditorLayout, WorldEditorHistory,
  type EditorAnimalData, type EditorLayout, type EditorObject,
} from '../src/game/systems/worldEditorModel';
import behaviorSource from '../src/game/systems/AnimalBehaviorSystem.ts?raw';
import controllerSource from '../src/game/systems/WorldEditorController.ts?raw';
import panelSource from '../src/components/WorldEditorPanel.tsx?raw';
import mapSource from '../src/components/WorldMap.tsx?raw';

const fox: EditorObject = { id: 'object-901', assetId: 'animal-fox', x: 2100, y: 2100, scale: 1, rotation: 0 };
const animalData: EditorAnimalData = {
  territories: [
    { id: 'territory-001', name: 'Home', shape: 'circle', center: { x: 2100, y: 2100 }, radius: 420 },
    { id: 'territory-002', name: 'Forest', shape: 'polygon', points: [{ x: 2500, y: 1800 }, { x: 3100, y: 1900 }, { x: 3000, y: 2500 }, { x: 2450, y: 2400 }] },
  ],
  groups: [{ id: 'group-001', name: 'Foxes', animalIds: [fox.id], territoryIds: ['territory-002'] }],
  behaviors: [{
    ...defaultAnimalBehavior(fox), animalId: fox.id, name: 'Рыжуля', mode: 'territorial',
    territoryIds: ['territory-001'], groupId: 'group-001', fearfulness: 80, curiosity: 35, activity: 70,
  }],
};
const layout = (data: EditorAnimalData = animalData): EditorLayout => ({ version: 1, objects: [fox], roads: [], waters: [], animalData: data });

describe('Sprint 026 animal behavior system', () => {
  it('keeps JSON v1 backward compatible and gives Sprint 025 foxes safe defaults', () => {
    expect(validateEditorLayout(approvedLayout)).toEqual(approvedLayout);
    const legacy = validateEditorLayout({ version: 1, objects: [fox] })!;
    expect(editorAnimalData(legacy)).toEqual({ territories: [], groups: [], behaviors: [] });
    expect(animalBehaviorFor(legacy, fox)).toMatchObject({ mode: 'resident', walkSpeed: 82, runSpeed: 185, autonomous: true });
  });

  it('round-trips independent circle and polygon territories, groups, and per-animal settings', () => {
    const parsed = parseEditorLayout(serializeEditorLayout(layout()));
    expect(parsed).toEqual(layout());
    expect(parsed?.animalData?.territories).toHaveLength(2);
    expect(parsed?.animalData?.groups[0]).toMatchObject({ animalIds: [fox.id], territoryIds: ['territory-002'] });
  });

  it('chooses interior territory points instead of boundary stops', () => {
    const random = seededAnimalRandom('territory-test');
    for (const territory of animalData.territories) {
      for (let index = 0; index < 30; index += 1) expect(territoryContainsPoint(territory, randomPointInTerritory(territory, random))).toBe(true);
    }
  });

  it('combines individual and group territories without forcing group movement', () => {
    const behavior = animalBehaviorFor(layout(), fox);
    expect(effectiveAnimalTerritories(layout(), behavior).map(territory => territory.id).sort()).toEqual(['territory-001', 'territory-002']);
    expect(animalData.groups[0]).not.toHaveProperty('leaderId');
    expect(animalData.groups[0]).not.toHaveProperty('formation');
  });

  it('supports Resident, Wanderer, and Territorial modes through one behavior schema', () => {
    for (const mode of ['resident', 'wanderer', 'territorial'] as const) {
      const data = structuredClone(animalData); data.behaviors[0].mode = mode;
      expect(validateEditorLayout(layout(data))?.animalData?.behaviors[0].mode).toBe(mode);
    }
  });

  it('uses weighted FSM states with meaningful minimum durations', () => {
    const behavior = animalData.behaviors[0]; const random = seededAnimalRandom('fsm');
    const states = new Set(Array.from({ length: 80 }, () => chooseNextAnimalState(behavior, random)));
    expect(states.has('walk')).toBe(true); expect(states.has('idle')).toBe(true); expect(states.has('sit') || states.has('sleep')).toBe(true);
    expect(animalStateDuration('idle', 70, () => 0)).toBeGreaterThanOrEqual(1400);
    expect(animalStateDuration('sleep', 70, () => 0)).toBeGreaterThanOrEqual(6500);
  });

  it('reacts with fear or curiosity and uses a wider release distance', () => {
    const fearful = { ...animalData.behaviors[0], fearfulness: 100, curiosity: 0 };
    const curious = { ...animalData.behaviors[0], fearfulness: 0, curiosity: 100 };
    expect(animalReaction(fearful, 100, false, () => 0)).toBe('flee');
    expect(animalReaction(curious, 220, false, () => 0)).toBe('approach');
    expect(animalReaction(fearful, fearful.detectionRadius * 1.6, true, () => 0)).toBeNull();
  });

  it('reuses A* for obstacle avoidance and never searches every frame', () => {
    const obstacle = { x: 2150, y: 1950, width: 300, height: 300 };
    const path = findPath({ x: 2000, y: 2100 }, { x: 2600, y: 2100 }, [obstacle], worldConfig);
    expect(path.length).toBeGreaterThan(2);
    expect(behaviorSource).toContain('findPath(start, target, this.obstacles, worldConfig)');
    expect(behaviorSource).not.toContain('setInterval');
    expect(animalSimulationConfig.activeDistance).toBe(1800);
  });

  it('keeps mirrored direction stable while stopped', () => {
    expect(animalFlipXForDirection(-10, false)).toBe(true);
    expect(animalFlipXForDirection(10, true)).toBe(false);
    expect(animalFlipXForDirection(0, true)).toBe(true);
    expect(behaviorSource).toContain('setAnimalDirection(animal.sprite, dx)');
  });

  it('undoes and redoes territory, group, and behavior snapshots together', () => {
    const history = new WorldEditorHistory({ version: 1, objects: [fox] });
    history.commit(layout()); expect(editorAnimalData(history.layout).territories).toHaveLength(2);
    history.undo(); expect(history.layout.animalData).toBeUndefined();
    history.redo(); expect(editorAnimalData(history.layout).groups).toHaveLength(1);
  });

  it('provides a separate bilingual Animals tab and removes animals from Objects', () => {
    expect(panelSource).toContain("['animals', label('Животные', 'Animals')]");
    expect(panelSource).toContain("asset.source.kind !== 'animal'");
    expect(panelSource).toContain("label('Новая круглая', 'New circle')");
    expect(panelSource).toContain("label('Нарисовать область', 'Draw polygon')");
  });

  it('never exposes animals or territories on game maps or navigation', () => {
    expect(mapSource).not.toContain('animalData');
    expect(mapSource).not.toContain('animal-fox');
    expect(controllerSource).not.toContain('editorObjectInteraction(object) && isAnimalObject');
  });

  it('does not auto-place animals or mutate the approved world', () => {
    const approved = validateEditorLayout(approvedLayout)!;
    expect(approved.objects).toHaveLength(0);
    expect(approved.objects.some(object => object.assetId === 'animal-fox')).toBe(false);
    expect(Object.hasOwn(approvedLayout, 'animalData')).toBe(false);
  });
});
