import { describe, expect, it } from 'vitest';
import { agentSegmentIsWalkable,findPath, isWalkable, nearestWalkable } from '../src/game/systems/pathfinding';

describe('A* pathfinding', () => {
  it('routes around a configured obstacle', () => {
    const route = findPath({x:50,y:50},{x:350,y:50},[{x:150,y:0,width:100,height:150}],{width:500,height:400},50,10);
    expect(route.length).toBeGreaterThan(2); expect(route.at(-1)).toEqual({x:350,y:50});
  });
  it('rejects a blocked destination', () => {
    expect(findPath({x:20,y:20},{x:100,y:100},[{x:80,y:80,width:50,height:50}],{width:300,height:300})).toEqual([]);
  });
  it('keeps movement inside configured walkable polygons',()=>{
    const navigation={cellSize:25,padding:5,agentRadius:8,walkablePolygons:[[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}]]};
    expect(isWalkable({x:100,y:100},navigation,[])).toBe(true);expect(isWalkable({x:240,y:100},navigation,[])).toBe(false);
    const nearest=nearestWalkable({x:235,y:100},navigation,[],100);expect(nearest).not.toBeNull();expect(isWalkable(nearest!,navigation,[])).toBe(true);
  });
  it('does not cut a diagonally blocked corner',()=>{const navigation={cellSize:25,padding:0,agentRadius:5,walkablePolygons:[[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}]]};const obstacles=[{x:45,y:0,width:40,height:70},{x:0,y:45,width:70,height:40}];expect(findPath({x:25,y:25},{x:125,y:125},obstacles,{width:200,height:200,navigation})).toEqual([]);});
  it('rejects a segment when the agent footprint touches a thin barrier',()=>{const navigation={cellSize:20,padding:0,agentRadius:12,walkablePolygons:[[{x:0,y:0},{x:300,y:0},{x:300,y:200},{x:0,y:200}]]};expect(agentSegmentIsWalkable({x:30,y:100},{x:270,y:100},navigation,[{x:145,y:0,width:10,height:200}],3)).toBe(false);});
});
