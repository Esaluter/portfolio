import { describe,expect,it } from 'vitest';
import { locationsConfig,projectList } from '../src/config';
import { dictionaries } from '../src/i18n/translations';
import { getInitialRoute,loadTransition,saveTransition } from '../src/game/systems/transitionState';

describe('Sprint 003 project registry',()=>{
  it('maps every project and section to a real world interaction',()=>{for(const project of projectList){const scene=locationsConfig[project.scene];expect(scene,project.id).toBeDefined();expect(scene.interactions.some(item=>item.id===project.interactionId),`${project.id}:${project.interactionId}`).toBe(true);if(project.kind!=='panel')expect(project.href,project.id).toBeTruthy();}});
  it('keeps interaction and finding ids unique',()=>{const ids=Object.values(locationsConfig).flatMap(scene=>scene.interactions.map(item=>item.id));expect(new Set(ids).size).toBe(ids.length);});
  it('has RU and EN strings for all project and location labels',()=>{for(const project of projectList)for(const key of [project.titleKey,project.descriptionKey]){expect(dictionaries.ru[key as keyof typeof dictionaries.ru],`ru:${key}`).toBeTruthy();expect(dictionaries.en[key as keyof typeof dictionaries.en],`en:${key}`).toBeTruthy();}for(const scene of Object.values(locationsConfig)){expect(dictionaries.ru[scene.titleKey as keyof typeof dictionaries.ru]).toBeTruthy();expect(dictionaries.en[scene.titleKey as keyof typeof dictionaries.en]).toBeTruthy();}});
  it('restores every local application through its return id',()=>{for(const project of projectList.filter(item=>item.kind==='local')){localStorage.clear();const scene=locationsConfig[project.scene];const entrance=Object.keys(scene.entrances)[0];saveTransition({scene:scene.id,entrance,externalApp:project.id,objectId:project.interactionId,position:scene.spawn});history.replaceState({},'',`/?returnFrom=${project.id}`);expect(getInitialRoute(),project.id).toMatchObject({scene:scene.id,position:scene.spawn,objectId:project.interactionId});expect(loadTransition()).toBeNull();}});
});
