import type { CollisionRect, InteractionConfig, NavigationConfig, Point } from '../../config';
import { agentSegmentIsWalkable } from './pathfinding';

export function selectNearestReachableInteraction(
  player:Point,
  items:InteractionConfig[],
  navigation:NavigationConfig,
  collisions:CollisionRect[],
){
  return items.reduce<InteractionConfig|null>((best,item)=>{
    const distance=Math.hypot(player.x-item.x,player.y-item.y);
    if(distance>item.radius||!agentSegmentIsWalkable(player,item,navigation,collisions))return best;
    if(!best)return item;
    return distance<Math.hypot(player.x-best.x,player.y-best.y)?item:best;
  },null);
}
