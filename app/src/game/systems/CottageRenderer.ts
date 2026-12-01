import Phaser from 'phaser';
import { cottageConfig } from '../../config';

export class CottageRenderer {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {}

  create() {
    const image = this.scene.add.image(cottageConfig.x, cottageConfig.y, cottageConfig.texture)
      .setOrigin(cottageConfig.origin.x, cottageConfig.origin.y)
      .setScale(cottageConfig.scale)
      .setDepth(cottageConfig.depthY);
    this.objects.push(image);
    return this;
  }

  destroy() {
    this.objects.forEach(object => object.destroy());
    this.objects = [];
  }
}
