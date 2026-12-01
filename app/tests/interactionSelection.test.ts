import { describe,expect,it } from 'vitest';
import type { InteractionConfig,NavigationConfig } from '../src/config';
import { selectNearestReachableInteraction } from '../src/game/systems/interactionSelection';

const navigation:NavigationConfig={cellSize:20,padding:0,agentRadius:8,walkablePolygons:[[{x:0,y:0},{x:300,y:0},{x:300,y:220},{x:0,y:220}]]};
const item=(id:string,x:number,y:number,radius=180):InteractionConfig=>({id,kind:'panel',labelKey:id,panel:'about',x,y,radius,visual:{width:40,height:40,scale:1,render:false}});

describe('interaction selection',()=>{
  it('chooses the closest interaction with a clear agent-sized segment',()=>{const blocked=item('blocked-near',125,100);const reachable=item('reachable',70,170);expect(selectNearestReachableInteraction({x:30,y:100},[blocked,reachable],navigation,[{x:75,y:70,width:18,height:60}])?.id).toBe('reachable');});
  it('ignores interactions outside their configured radius',()=>{expect(selectNearestReachableInteraction({x:20,y:20},[item('far',250,180,80)],navigation,[])).toBeNull();});
});
