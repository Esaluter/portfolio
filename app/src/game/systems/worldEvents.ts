import Phaser from 'phaser';
import type { InteractionConfig } from '../../config';
import { emitGameEvent } from '../events';

export class WorldEvents{
  private seen=new Set<string>();
  constructor(private scene:Phaser.Scene,private points:InteractionConfig[]){}
  update(x:number,y:number){for(const point of this.points){if(this.seen.has(point.id))continue;const distance=Phaser.Math.Distance.Between(x,y,point.x,point.y);if(distance>point.radius*1.75)continue;this.seen.add(point.id);const pulse=this.scene.add.circle(point.x,point.y,26,0xffda8a,.18).setDepth(47).setBlendMode(Phaser.BlendModes.ADD);this.scene.tweens.add({targets:pulse,scale:3,alpha:0,duration:900,onComplete:()=>pulse.destroy()});emitGameEvent('ui:toast',{messageKey:'toast.discovery'});}}
}
