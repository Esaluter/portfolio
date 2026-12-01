import { assetsConfig,getSceneConfig,type SceneId } from '../../config';
import { preloadPlayer } from '../systems/assetLoader';
import { BaseScene } from './BaseScene';

type DistrictImage='technology'|'festival'|'industrial';
export class DistrictScene extends BaseScene{
  constructor(private id:SceneId,private image:DistrictImage){super(id);}
  preload(){preloadPlayer(this);if(!this.textures.exists(this.image))this.load.image(this.image,assetsConfig.images[this.image]);}
  create(data:{entrance?:string;position?:{x:number;y:number};camera?:{scrollX:number;scrollY:number;zoom:number}}){this.createWorld(this.id,data.entrance,data.position,data.camera);this.cameras.main.fadeIn(360,6,15,18);}
  protected createEnvironment(){const c=getSceneConfig(this.id);this.add.image(c.width/2,c.height/2,this.image).setDisplaySize(c.width,c.height).setDepth(-20);}
}
