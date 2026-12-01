import Phaser from 'phaser';
import type { InteractionConfig } from '../../config';

type Entry={container:Phaser.GameObjects.Container;image:Phaser.GameObjects.Image};

export class InteractiveObjects{
  private entries=new Map<string,Entry>();

  constructor(private scene:Phaser.Scene,items:InteractionConfig[],foundIds:string[]){
    for(const [index,item] of items.entries()){
      if(item.visual.render===false||!item.visual.assetKey)continue;
      const {assetKey,width,height,scale,anchorX=.5,anchorY=1,offsetX=0,offsetY=0,depthOffset=0,bob=0}=item.visual;
      const baseX=item.x+offsetX,baseY=item.y+offsetY;
      const container=scene.add.container(baseX,baseY).setDepth(baseY+depthOffset);
      const image=scene.add.image(0,0,assetKey).setDisplaySize(width*scale,height*scale).setOrigin(anchorX,anchorY);
      const shadowConfig=item.visual.shadow;
      if(item.kind!=='finding'&&shadowConfig!==false){
        const shadowWidth=shadowConfig?.width??width*scale*.68,shadowHeight=shadowConfig?.height??Math.max(9,height*scale*.075);
        const shadow=scene.add.ellipse(shadowConfig?.offsetX??0,shadowConfig?.offsetY??-2,shadowWidth,shadowHeight,0x06100d,shadowConfig?.alpha??.24);
        const softEdge=scene.add.ellipse(shadowConfig?.offsetX??0,shadowConfig?.offsetY??-2,shadowWidth*1.22,shadowHeight*1.45,0x06100d,(shadowConfig?.alpha??.24)*.32);
        container.add([softEdge,shadow]);
      }
      container.add(image);
      if(foundIds.includes(item.id))container.setAlpha(.34);
      if(bob>0)scene.tweens.add({targets:container,y:baseY-bob,duration:1050+index*31,yoyo:true,repeat:-1,ease:'Sine.inOut'});
      this.entries.set(item.id,{container,image});
    }
  }

  setActive(id:string|null){
    for(const [key,entry] of this.entries){
      const active=key===id;
      entry.container.setScale(active?1.055:1);
      if(active)entry.image.setTint(0xeafff8);else entry.image.clearTint();
    }
  }

  markFound(id:string){
    const entry=this.entries.get(id);if(!entry)return;
    this.scene.tweens.add({targets:entry.container,scale:1.35,alpha:.18,duration:300,yoyo:true,onComplete:()=>entry.container.setScale(1).setAlpha(.34)});
  }

  destroy(){for(const entry of this.entries.values())entry.container.destroy();this.entries.clear();}
}
