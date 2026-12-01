import Phaser from 'phaser';
import { workshopConfig } from '../../config';

export class WorkshopRenderer {
  private image?: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene) {}

  create() {
    this.image = this.scene.add.image(workshopConfig.x, workshopConfig.y, workshopConfig.texture)
      .setOrigin(workshopConfig.origin.x, workshopConfig.origin.y)
      .setScale(workshopConfig.scale)
      .setDepth(workshopConfig.depthY);
    return this;
  }

  destroy() { this.image?.destroy(); }
}
