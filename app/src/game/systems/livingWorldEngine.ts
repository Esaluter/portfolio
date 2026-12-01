import Phaser from 'phaser';
import type { EffectsQuality,Point,WorldEffectConfig } from '../../config';

type Root={object:Phaser.GameObjects.GameObject&{setVisible:(visible:boolean)=>unknown};bounds:Phaser.Geom.Rectangle};

const seeded=(id:string,index:number,salt=0)=>{let value=2166136261;for(const char of `${id}:${index}:${salt}`)value=Math.imul(value^char.charCodeAt(0),16777619);return((value>>>0)%10000)/10000;};
const direction=(value?:Point)=>{const vector=new Phaser.Math.Vector2(value?.x??1,value?.y??0);return vector.lengthSq()?vector.normalize():new Phaser.Math.Vector2(1,0);};

export function resolveEffectsQuality(requested:EffectsQuality,reducedMotion=false,devicePixelRatio=1,viewportWidth=1280):EffectsQuality{
  if(requested==='off')return'off';
  if(requested==='reduced'||reducedMotion||devicePixelRatio>2.25||viewportWidth<760)return'reduced';
  return'full';
}

export function validateWorldEffect(effect:WorldEffectConfig,hasAsset:((key:string)=>boolean)=()=>true){
  const errors:string[]=[];
  if(!effect.id)errors.push('id');
  if(!Number.isFinite(effect.x)||!Number.isFinite(effect.y))errors.push('position');
  if(!(effect.width>0)||!(effect.height>0))errors.push('size');
  if(!(effect.speed>0))errors.push('speed');
  if(effect.intensity<0||effect.intensity>1)errors.push('intensity');
  if(effect.alpha<0||effect.alpha>1)errors.push('alpha');
  if(effect.count!==undefined&&(!Number.isInteger(effect.count)||effect.count<1||effect.count>80))errors.push('count');
  if(effect.mask&&effect.mask.length<3)errors.push('mask');
  if(effect.assetKey&&!hasAsset(effect.assetKey))errors.push('asset');
  return errors;
}

export class LivingWorldEngine{
  private roots:Root[]=[];
  private tweens:Phaser.Tweens.Tween[]=[];
  private masks:Phaser.GameObjects.Graphics[]=[];
  private quality:EffectsQuality='off';

  constructor(private scene:Phaser.Scene,private configs:WorldEffectConfig[],quality:EffectsQuality){this.setQuality(quality);}

  get activeCount(){return this.roots.length;}

  setQuality(quality:EffectsQuality){
    if(quality===this.quality)return;
    this.clear();this.quality=quality;
    if(quality==='off')return;
    for(const config of this.configs){
      if(config.minQuality==='full'&&quality==='reduced')continue;
      if(validateWorldEffect(config,key=>this.scene.textures.exists(key)).length)continue;
      this.create(config);
    }
  }

  update(){
    const view=this.scene.cameras.main.worldView;
    for(const root of this.roots)root.object.setVisible(Phaser.Geom.Intersects.RectangleToRectangle(view,root.bounds));
  }

  destroy(){this.clear();this.quality='off';}

  private count(config:WorldEffectConfig){const base=config.count??1;return this.quality==='reduced'?Math.max(1,Math.ceil(base*.45)):base;}
  private duration(config:WorldEffectConfig,multiplier=1){return Math.max(650,Math.round(3200/(config.speed*multiplier)));}
  private alpha(config:WorldEffectConfig){return config.alpha*(this.quality==='reduced'?.72:1);}
  private addRoot(object:Root['object'],config:WorldEffectConfig,padding=40){object.setData('ambientEffect',true);this.roots.push({object,bounds:new Phaser.Geom.Rectangle(config.x-config.width/2-padding,config.y-config.height/2-padding,config.width+padding*2,config.height+padding*2)});}
  private addTween(config:Phaser.Types.Tweens.TweenBuilderConfig){const tween=this.scene.tweens.add(config);this.tweens.push(tween);return tween;}
  private maskedContainer(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth);
    const maskShape=this.scene.make.graphics({x:config.x,y:config.y});maskShape.setVisible(false).fillStyle(0xffffff,1);
    if(config.mask){maskShape.beginPath();maskShape.moveTo(config.mask[0].x,config.mask[0].y);config.mask.slice(1).forEach(point=>maskShape.lineTo(point.x,point.y));maskShape.closePath();maskShape.fillPath();}
    else maskShape.fillEllipse(0,0,config.width,config.height);
    container.setMask(maskShape.createGeometryMask());this.masks.push(maskShape);this.addRoot(container,config);return container;
  }

  private create(config:WorldEffectConfig){
    if(config.assetKey){this.createAsset(config);return;}
    if(config.type==='waterfall'){this.createWaterfall(config);return;}
    if(config.type==='water-flow'){this.createWaterFlow(config);return;}
    if(config.type==='smoke'){this.createSmoke(config);return;}
    if(config.type==='foliage-sway'){this.createFoliage(config);return;}
    if(config.type==='ambient-particles'){this.createParticles(config);return;}
    if(config.type==='light-pulse'){this.createLights(config);return;}
    this.createDrift(config);
  }

  private createAsset(config:WorldEffectConfig){
    if(!config.assetKey||!this.scene.textures.exists(config.assetKey))return;
    const image=this.scene.add.image(config.x,config.y,config.assetKey).setDisplaySize(config.width,config.height).setAlpha(this.alpha(config)).setDepth(config.depth);
    this.addRoot(image,config);const dir=direction(config.direction);this.addTween({targets:image,x:image.x+dir.x*config.width*.18,y:image.y+dir.y*config.height*.18,alpha:this.alpha(config)*.55,duration:this.duration(config),yoyo:true,repeat:-1,ease:'Sine.inOut'});
  }

  private createWaterfall(config:WorldEffectConfig){
    const container=this.maskedContainer(config),count=this.count(config),dir=direction(config.direction),color=config.color??0xcafff5;
    const veil=this.scene.add.rectangle(0,0,config.width,config.height,color,this.alpha(config)*.18);container.add(veil);
    for(let i=0;i<count;i++){
      const x=-config.width*.42+seeded(config.id,i)*config.width*.84,y=-config.height*.62+seeded(config.id,i,1)*config.height*.5;
      const streak=this.scene.add.ellipse(x,y,2+seeded(config.id,i,2)*6,config.height*(.18+seeded(config.id,i,3)*.2),color,this.alpha(config)*(.55+config.intensity*.55)).setBlendMode(Phaser.BlendModes.ADD);
      container.add(streak);this.addTween({targets:streak,x:x+dir.x*config.width*.16,y:y+dir.y*config.height*1.25,duration:this.duration(config,.9+seeded(config.id,i,4)*.35),delay:seeded(config.id,i,5)*1200,repeat:-1,ease:'Linear'});
    }
    const foamCount=this.quality==='reduced'?2:4;
    for(let i=0;i<foamCount;i++){const foam=this.scene.add.ellipse(config.x-config.width*.16+i*config.width*.11,config.y+config.height*.43,config.width*.34,12,color,this.alpha(config)*.5).setDepth(config.depth+1).setBlendMode(Phaser.BlendModes.ADD);this.addRoot(foam,{...config,x:foam.x,y:foam.y,width:config.width*.5,height:30},10);this.addTween({targets:foam,scaleX:1.5,alpha:.02,duration:this.duration(config,1.8)+i*130,yoyo:true,repeat:-1,ease:'Sine.inOut'});}
  }

  private createWaterFlow(config:WorldEffectConfig){
    const container=this.maskedContainer(config),count=this.count(config),dir=direction(config.direction),color=config.color??0xbffbf2;
    for(let i=0;i<count;i++){
      const x=-config.width*.45+seeded(config.id,i)*config.width*.9,y=-config.height*.45+seeded(config.id,i,1)*config.height*.9;
      const ripple=this.scene.add.ellipse(x,y,config.width*(.08+seeded(config.id,i,2)*.12),2+seeded(config.id,i,3)*4,color,this.alpha(config)*(.45+config.intensity*.5)).setRotation(Math.atan2(dir.y,dir.x)).setBlendMode(Phaser.BlendModes.ADD);
      container.add(ripple);this.addTween({targets:ripple,x:x+dir.x*config.width*.48,y:y+dir.y*config.height*.48,alpha:this.alpha(config)*.08,duration:this.duration(config,1.15+seeded(config.id,i,4)*.4),delay:seeded(config.id,i,5)*900,repeat:-1,ease:'Sine.inOut'});
    }
  }

  private createSmoke(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth),count=this.count(config),dir=direction(config.direction),color=config.color??0xe5ebe8;this.addRoot(container,config);
    for(let i=0;i<count;i++){const x=(seeded(config.id,i)-.5)*config.width*.7,y=config.height*.42-seeded(config.id,i,1)*config.height*.18;const puff=this.scene.add.ellipse(x,y,15+seeded(config.id,i,2)*22,9+seeded(config.id,i,3)*13,color,this.alpha(config));container.add(puff);this.addTween({targets:puff,x:x+dir.x*config.width*.55,y:y+dir.y*config.height*.9,alpha:0,scale:1.8,duration:this.duration(config,.72+seeded(config.id,i,4)*.32),delay:i*this.duration(config)*.16,repeat:-1,ease:'Sine.out'});}
  }

  private createDrift(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth),count=this.count(config),dir=direction(config.direction),color=config.color??0xddece8;this.addRoot(container,config);
    for(let i=0;i<count;i++){const x=-config.width*.42+i*(config.width/Math.max(1,count-1)),y=(seeded(config.id,i)-.5)*config.height*.45;const cloud=this.scene.add.ellipse(x,y,config.width*(.24+seeded(config.id,i,1)*.18),config.height*(.25+seeded(config.id,i,2)*.25),color,this.alpha(config));container.add(cloud);this.addTween({targets:cloud,x:x+dir.x*config.width*.35,y:y+dir.y*config.height*.35,alpha:this.alpha(config)*.35,duration:this.duration(config,.24),yoyo:true,repeat:-1,ease:'Sine.inOut'});}
  }

  private createFoliage(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth),count=this.count(config),color=config.color??0x9fca69;this.addRoot(container,config);
    for(let i=0;i<count;i++){const cluster=this.scene.add.container((seeded(config.id,i)-.5)*config.width,(seeded(config.id,i,1)-.5)*config.height);for(let leaf=0;leaf<3;leaf++)cluster.add(this.scene.add.ellipse((leaf-1)*7,-leaf*3,18,7,color,this.alpha(config)*(1-leaf*.12)).setRotation((leaf-1)*.4));container.add(cluster);this.addTween({targets:cluster,angle:(seeded(config.id,i,2)>.5?1:-1)*(4+config.intensity*5),x:cluster.x+8,y:cluster.y-3,duration:this.duration(config,1.25)+i*47,yoyo:true,repeat:-1,ease:'Sine.inOut'});}
  }

  private createParticles(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth),count=this.count(config),dir=direction(config.direction),color=config.color??0xffedaa;this.addRoot(container,config);
    for(let i=0;i<count;i++){const x=(seeded(config.id,i)-.5)*config.width,y=(seeded(config.id,i,1)-.5)*config.height,radius=1.5+seeded(config.id,i,2)*3;const mote=this.scene.add.circle(x,y,radius,color,this.alpha(config)*(.5+seeded(config.id,i,3)*.5));container.add(mote);this.addTween({targets:mote,x:x+dir.x*(24+config.width*.08),y:y+dir.y*(20+config.height*.08),alpha:this.alpha(config)*.15,duration:this.duration(config,.55+seeded(config.id,i,4)*.35),delay:seeded(config.id,i,5)*1000,yoyo:true,repeat:-1,ease:'Sine.inOut'});}
  }

  private createLights(config:WorldEffectConfig){
    const container=this.scene.add.container(config.x,config.y).setDepth(config.depth),count=this.count(config),color=config.color??0xffd37a;this.addRoot(container,config);
    for(let i=0;i<count;i++){const cols=Math.ceil(Math.sqrt(count)),x=count===1?0:((i%cols)/(Math.max(1,cols-1))-.5)*config.width,y=count===1?0:((Math.floor(i/cols)/Math.max(1,Math.ceil(count/cols)-1))-.5)*config.height;const light=this.scene.add.ellipse(x,y,Math.max(12,config.width/Math.max(2,cols*2)),Math.max(8,config.height/Math.max(2,cols*3)),color,this.alpha(config)).setBlendMode(Phaser.BlendModes.ADD);container.add(light);this.addTween({targets:light,alpha:this.alpha(config)*.25,scale:1.18,duration:this.duration(config,1.6)+i*61,yoyo:true,repeat:-1,ease:'Sine.inOut'});}
  }

  private clear(){
    for(const tween of this.tweens)tween.stop();this.tweens=[];
    for(const root of this.roots)root.object.destroy();this.roots=[];
    for(const mask of this.masks)mask.destroy();this.masks=[];
  }
}
