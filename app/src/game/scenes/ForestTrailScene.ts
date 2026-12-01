import { assetsConfig,getSceneConfig } from '../../config';
import { BaseScene } from './BaseScene';
import { preloadPlayer } from '../systems/assetLoader';

export class ForestTrailScene extends BaseScene{
  constructor(){super('forest-trail');}
  preload(){preloadPlayer(this);if(!this.textures.exists('forest'))this.load.image('forest',assetsConfig.images.forest);}
  create(data:{entrance?:string;position?:{x:number;y:number};camera?:{scrollX:number;scrollY:number;zoom:number}}){this.createWorld('forest-trail',data.entrance,data.position,data.camera);this.cameras.main.fadeIn(360,5,15,12);}
  protected createEnvironment(){const c=getSceneConfig('forest-trail');this.add.image(c.width/2,c.height/2,'forest').setDisplaySize(c.width,c.height).setDepth(-20);}
}
