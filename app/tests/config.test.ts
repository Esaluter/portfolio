import { describe, expect, it } from 'vitest';
import { assetsConfig, getSceneConfig, locationsConfig, playerConfig, projectsConfig } from '../src/config';
import { isWalkable } from '../src/game/systems/pathfinding';
import interactiveObjectsSource from '../src/game/systems/interactiveObjects.ts?raw';

describe('portfolio configuration', () => {
  it('has a safe fallback scene and valid entrances', () => {
    expect(getSceneConfig('missing').id).toBe('green-valley');
    Object.values(locationsConfig).forEach(scene => {
      expect(scene.width).toBeGreaterThan(0); expect(scene.height).toBeGreaterThan(0);
      expect(scene.spawn.x).toBeGreaterThanOrEqual(0); expect(scene.spawn.x).toBeLessThanOrEqual(scene.width);
      expect(scene.spawn.y).toBeGreaterThanOrEqual(0); expect(scene.spawn.y).toBeLessThanOrEqual(scene.height);
      scene.interactions.forEach(item=>expect(isWalkable({x:item.x,y:item.y},scene.navigation,scene.collisions),`${scene.id}:${item.id}`).toBe(true));
    });
  });
  it('keeps all animation assets replaceable and configured', () => {
    Object.values(playerConfig.animations).forEach(animation => {
      expect(animation.frames).toBeGreaterThan(0);
      expect(assetsConfig.spritesheets[animation.asset]).toMatch(/assets\/player/);
    });
  });
  it('gives every visible interaction a resolvable and grounded visual config',()=>{for(const scene of Object.values(locationsConfig))for(const item of scene.interactions){expect(item.visual?.width,`${scene.id}:${item.id}:width`).toBeGreaterThan(20);expect(item.visual?.height,`${scene.id}:${item.id}:height`).toBeGreaterThan(20);expect(item.visual?.scale,`${scene.id}:${item.id}:scale`).toBeGreaterThan(0);expect(item.visual.anchorX??.5,`${scene.id}:${item.id}:anchorX`).toBeGreaterThanOrEqual(0);expect(item.visual.anchorX??.5,`${scene.id}:${item.id}:anchorX`).toBeLessThanOrEqual(1);expect(item.visual.anchorY??1,`${scene.id}:${item.id}:anchorY`).toBeGreaterThanOrEqual(0);expect(item.visual.anchorY??1,`${scene.id}:${item.id}:anchorY`).toBeLessThanOrEqual(1);expect(Number.isFinite(item.visual.depthOffset??0),`${scene.id}:${item.id}:depth`).toBe(true);if(item.visual.render===false)continue;const key=item.visual.assetKey!;expect(assetsConfig.objects[key],`${scene.id}:${item.id}:asset-key`).toMatch(/assets\/objects\/.+\.png$/);}});
  it('uses dedicated assets for the station, transitions and all eight findings',()=>{const all=Object.values(locationsConfig).flatMap(scene=>scene.interactions);const findings=all.filter(item=>item.kind==='finding');expect(findings).toHaveLength(8);expect(new Set(findings.map(item=>item.visual.assetKey)).size).toBe(8);expect(all.find(item=>item.id==='contacts')?.visual.assetKey).toBe('communicationStation');for(const item of all.filter(item=>item.kind==='scene'))expect(item.visual.assetKey,item.id).toBeTruthy();});
  it('keeps valley transition actions stable while using the polished landmark scale',()=>{const valley=locationsConfig['green-valley'];const expected={forest:['forest-trail','valley'],technology:['technology-quarter','valley'],festival:['festival-hollow','valley'],industrial:['industrial-harbor','valley']} as const;for(const [id,[targetScene,targetEntrance]] of Object.entries(expected)){const item=valley.interactions.find(candidate=>candidate.id===id);expect(item?.kind,id).toBe('scene');expect([item?.targetScene,item?.targetEntrance],id).toEqual([targetScene,targetEntrance]);expect(item?.visual.width,id).toBeGreaterThanOrEqual(id==='technology'?100:420);expect(item?.visual.height,id).toBeGreaterThanOrEqual(id==='technology'?140:300);}const station=valley.interactions.find(item=>item.id==='contacts');expect(station?.kind).toBe('panel');expect(station?.panel).toBe('contact');expect(station?.visual.width).toBeGreaterThanOrEqual(490);expect(station?.visual.height).toBeGreaterThanOrEqual(700);});
  it('does not depend on debug mode or generated geometry for interaction art',()=>{expect(interactiveObjectsSource).not.toContain('GameObjects.Graphics');expect(interactiveObjectsSource).not.toContain('add.graphics');expect(interactiveObjectsSource).not.toContain('add.text');expect(interactiveObjectsSource).not.toContain('import.meta.env.DEV');});
  it('has no interaction without a resolvable action',()=>{for(const scene of Object.values(locationsConfig))for(const item of scene.interactions){if(item.kind==='scene')expect(locationsConfig[item.targetScene!]?.entrances[item.targetEntrance!],item.id).toBeDefined();else if(item.kind==='external')expect(projectsConfig[item.href as keyof typeof projectsConfig],item.id).toBeDefined();else if(item.kind==='finding')expect(item.descriptionKey,item.id).toBeTruthy();else expect(item.panel,item.id).toBeTruthy();}});
});
