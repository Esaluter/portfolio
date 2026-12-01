import { beforeEach, describe, expect, it } from 'vitest';
import { getInitialRoute, loadTransition, resolveSpawn, saveTransition, validateTransition } from '../src/game/systems/transitionState';
import { locationsConfig } from '../src/config';

describe('transition state', () => {
  beforeEach(() => localStorage.clear());
  it('saves and restores external return context', () => {
    saveTransition({ scene: 'green-valley', entrance: 'snake', externalApp: 'snake' });
    expect(loadTransition()).toMatchObject({ scene: 'green-valley', entrance: 'snake' });
    expect(resolveSpawn('green-valley', 'snake')).toEqual({ x: 1700, y: 1030 });
  });
  it('rejects invalid and unavailable entrances', () => {
    expect(validateTransition(null)).toBeNull();
    expect(validateTransition({ scene: 'archive-room', entrance: 'missing' })).toBeNull();
    expect(resolveSpawn('archive-room', 'missing')).toEqual({ x: 640, y: 690 });
  });
  it('restores exact external position and camera then clears return context',()=>{saveTransition({scene:'green-valley',entrance:'snake',externalApp:'snake',position:{x:1512,y:1004},camera:{scrollX:900,scrollY:420,zoom:.86},language:'en'});history.replaceState({},'', '/?returnFrom=snake&lang=en');expect(getInitialRoute()).toMatchObject({position:{x:1512,y:1004},camera:{scrollX:900,scrollY:420,zoom:.86},language:'en'});expect(loadTransition()).toBeNull();expect(location.search).toBe('?lang=en');});
  it('keeps every configured scene transition resolvable',()=>{for(const scene of Object.values(locationsConfig))for(const item of scene.interactions.filter(i=>i.kind==='scene')){expect(locationsConfig[item.targetScene!],`${scene.id}:${item.id}`).toBeDefined();expect(locationsConfig[item.targetScene!].entrances[item.targetEntrance!],`${scene.id}:${item.id}:entrance`).toBeDefined();}});
});
