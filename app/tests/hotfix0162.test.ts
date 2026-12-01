import { beforeEach, describe, expect, it } from 'vitest';
import { groundMapConfig, pathsConfig, surfaceTypesConfig, worldConfig } from '../src/config';
import { readFoundationPosition, saveFoundationPosition } from '../src/game/systems/foundationReturnState';
import { createGroundLayout } from '../src/game/systems/groundLayout';

describe('Hotfix 016.2 sand seams and initial crossroads', () => {
  beforeEach(() => sessionStorage.clear());

  it('does not transform adjacent sand quadrants', () => {
    const core = groundMapConfig.regions.find(region => region.id === 'golden-sands-core')!;
    const tiles = createGroundLayout(core, surfaceTypesConfig['desert-sand']);
    expect(surfaceTypesConfig['desert-sand'].randomFlip).not.toBe(true);
    expect(tiles.every(tile => !tile.flipX && !tile.flipY)).toBe(true);
    expect(tiles.slice(0, 4).map(tile => tile.cropX)).toEqual([0, 627, 0, 627]);
  });

  it('uses the exact shared point of the original forest roads for a new visitor', () => {
    const central = pathsConfig.find(path => path.id === 'central-forest-path')!;
    const cross = pathsConfig.find(path => path.id === 'forest-cross-path')!;
    expect(central.points).toContainEqual(worldConfig.spawn);
    expect(cross.points).toContainEqual(worldConfig.spawn);
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
    expect(readFoundationPosition()).toEqual(worldConfig.spawn);
  });

  it('returns to the crossroads on a regular reload despite a stored position', () => {
    const saved = { x: -1864, y: 1380 };
    saveFoundationPosition(saved);
    expect(readFoundationPosition()).toEqual(worldConfig.spawn);
    expect(worldConfig.spawn).toEqual({ x: 2050, y: 2050 });
  });

  it('restores a valid position only when returning from a local application', () => {
    const saved = { x: -1864, y: 1380 };
    saveFoundationPosition(saved);
    history.replaceState({}, '', '/?returnFrom=snake&lang=ru');
    expect(readFoundationPosition()).toEqual(saved);
    expect(location.search).toBe('?lang=ru');
  });

  it('does not let a pre-hotfix session position hide the corrected initial spawn', () => {
    sessionStorage.setItem('portfolio-v2-world-position', JSON.stringify({ x: -1864, y: 1380 }));
    expect(readFoundationPosition()).toEqual(worldConfig.spawn);
  });

  it('falls back to the crossroads when stored coordinates are invalid', () => {
    saveFoundationPosition({ x: -9999, y: 1380 });
    expect(readFoundationPosition()).toEqual(worldConfig.spawn);
  });
});
