import { assetsConfig, getSceneConfig } from '../../config';
import { BaseScene } from './BaseScene';
import { preloadPlayer } from '../systems/assetLoader';

export class GreenValleyScene extends BaseScene {
  constructor() { super('green-valley'); }

  preload() {
    preloadPlayer(this);
    this.load.image('valley', assetsConfig.images.valley);
    this.load.image('cottage', assetsConfig.images.cottage);
    this.load.image('workshop', assetsConfig.images.workshop);
    this.load.image('forest', assetsConfig.images.forest);
  }

  create(data: { entrance?: string; position?: {x:number;y:number}; camera?: {scrollX:number;scrollY:number;zoom:number} }) { this.createWorld('green-valley', data.entrance,data.position,data.camera);this.cameras.main.fadeIn(360, 8, 21, 19); }

  protected createEnvironment() {
    const config = getSceneConfig('green-valley');
    this.add.image(config.width/2, config.height/2, 'valley').setDisplaySize(config.width, config.height).setDepth(-20);
    this.add.ellipse(620, 875, 420, 130, 0x0a2018, 0.34).setDepth(3);
    this.add.image(620, 785, 'cottage').setScale(0.47).setDepth(4);
    this.add.ellipse(1660, 780, 470, 140, 0x0a2018, 0.34).setDepth(3);
    this.add.image(1660, 690, 'workshop').setScale(0.48).setDepth(4);
  }
}
