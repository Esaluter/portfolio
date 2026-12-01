import { BaseScene } from './BaseScene';
import { preloadPlayer } from '../systems/assetLoader';

export class ArchiveRoomScene extends BaseScene {
  constructor() { super('archive-room'); }
  preload(){preloadPlayer(this);}
  create(data: { entrance?: string; position?: {x:number;y:number}; camera?: {scrollX:number;scrollY:number;zoom:number} }) { this.createWorld('archive-room', data.entrance,data.position,data.camera); this.cameras.main.fadeIn(340, 8, 16, 18); }

  protected createEnvironment() {
    this.cameras.main.setBackgroundColor('#091513');
    const g = this.add.graphics().setDepth(-10);
    g.fillGradientStyle(0x183b34, 0x183b34, 0x07110f, 0x07110f, 1);
    g.fillRect(0, 0, 1280, 820);
    g.fillStyle(0x2d5a4d, 0.9); g.fillRoundedRect(110, 100, 1060, 540, 26);
    g.fillStyle(0x10231f, 1); g.fillRoundedRect(135, 126, 1010, 488, 18);
    for (let i=0;i<5;i+=1) {
      g.fillStyle(0x8f7041, 1); g.fillRoundedRect(190+i*190, 190, 135, 280, 8);
      g.fillStyle(0xffd28a, 0.75); g.fillRect(205+i*190, 220, 105, 7); g.fillRect(205+i*190, 295, 105, 7); g.fillRect(205+i*190, 370, 105, 7);
    }
    this.add.text(640, 90, 'ARCHIVE // 001', { fontFamily: 'Georgia, serif', fontSize: '24px', color: '#b9e5d5', letterSpacing: 8 }).setOrigin(0.5).setDepth(2);
    this.add.text(640, 530, 'ideas · experiments · fragments', { fontFamily: 'system-ui', fontSize: '17px', color: '#789e91' }).setOrigin(0.5).setDepth(2);
  }
}
