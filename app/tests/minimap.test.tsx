import { describe,expect,it } from 'vitest';
import { worldToMap } from '../src/components/minimapGeometry';
import { locationsConfig } from '../src/config';

describe('MiniMap 2.0 coordinate transform',()=>{
  it('maps world corners and center to percentages',()=>{expect(worldToMap(0,0,2000,1000)).toEqual({left:'0%',top:'0%'});expect(worldToMap(1000,500,2000,1000)).toEqual({left:'50%',top:'50%'});expect(worldToMap(2000,1000,2000,1000)).toEqual({left:'100%',top:'100%'});});
  it('clamps markers to the viewport',()=>{expect(worldToMap(-20,1200,1000,1000)).toEqual({left:'0%',top:'100%'});});
  it('keeps every configured marker inside its scene',()=>{for(const scene of Object.values(locationsConfig))for(const item of scene.interactions){const p=worldToMap(item.x,item.y,scene.width,scene.height);expect(parseFloat(p.left),`${scene.id}:${item.id}:x`).toBeGreaterThanOrEqual(0);expect(parseFloat(p.left)).toBeLessThanOrEqual(100);expect(parseFloat(p.top)).toBeGreaterThanOrEqual(0);expect(parseFloat(p.top)).toBeLessThanOrEqual(100);}});
});
