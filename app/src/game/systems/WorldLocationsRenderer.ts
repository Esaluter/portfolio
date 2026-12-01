import Phaser from 'phaser';
import { worldLocationCollision, worldLocationsConfig, type CollisionRect } from '../../config';

export class WorldLocationsRenderer {
  private images: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene) {}

  create() {
    for (const config of worldLocationsConfig) {
      const image = this.scene.add.image(config.x, config.y, config.texture)
        .setOrigin(config.origin.x, config.origin.y)
        .setScale(config.scale)
        .setDepth(config.depthY);
      this.images.push(image);
      for (const decoration of config.decorations ?? []) {
        const detail = this.scene.add.image(config.x + decoration.offsetX, config.y + decoration.offsetY, decoration.texture)
          .setOrigin(0.5, 0.96)
          .setScale(decoration.scale)
          .setDepth(config.depthY + decoration.depthOffset);
        this.images.push(detail);
      }
    }
    return this;
  }

  destroy() { this.images.forEach(image => image.destroy()); }
}

export function createWorldLocationColliderGroup(scene: Phaser.Scene, obstacles: readonly CollisionRect[]) {
  const group = scene.physics.add.staticGroup();
  obstacles.forEach(rect => {
    const zone = scene.add.rectangle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height, 0xffffff, 0);
    scene.physics.add.existing(zone, true);
    group.add(zone);
  });
  return group;
}

export function buildWorldLocationCollisions() {
  return worldLocationsConfig.map(worldLocationCollision);
}
