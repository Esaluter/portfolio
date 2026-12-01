import { beforeEach,describe,expect,it } from 'vitest';
import { defaultSave,loadSave,patchSave,validateSave,writeSave } from '../src/game/systems/saveState';

describe('versioned save state',()=>{
  beforeEach(()=>localStorage.clear());
  it('round-trips position, settings and progress',()=>{const save=defaultSave();save.scene='forest-trail';save.position={x:860,y:1080};save.audio={enabled:true,volume:.4};save.secrets=['hollow-tree'];writeSave(save);expect(loadSave()).toMatchObject({scene:'forest-trail',position:{x:860,y:1080},audio:{enabled:true,volume:.4},secrets:['hollow-tree']});patchSave({effects:'reduced'});expect(loadSave()?.effects).toBe('reduced');});
  it('rejects corrupt and obsolete data',()=>{expect(validateSave({version:1})).toBeNull();localStorage.setItem('portfolio-v2-save','{bad');expect(loadSave()).toBeNull();expect(validateSave({...defaultSave(),position:{x:Number.NaN,y:1}})).toBeNull();});
  it('migrates Sprint 002 saves and preserves discoveries',()=>{const old={...defaultSave(),version:2,effects:true,findings:undefined,secrets:['secret-stone']};const migrated=validateSave(old);expect(migrated?.version).toBe(4);expect(migrated?.effects).toBe('full');expect(migrated?.findings).toEqual(['secret-stone']);});
  it('migrates Sprint 006 effect toggles to quality levels',()=>{expect(validateSave({...defaultSave(),version:3,effects:false})?.effects).toBe('off');expect(validateSave({...defaultSave(),version:3,effects:true})?.effects).toBe('full');});
  it('persists newly discovered findings',()=>{writeSave(defaultSave());patchSave({findings:['old-note','unknown-tracks']});expect(loadSave()?.findings).toEqual(['old-note','unknown-tracks']);});
});
