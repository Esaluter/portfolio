import Phaser from 'phaser';
import { desertConfig, type CollisionRect } from '../../config';

export class DesertRenderer {
  private images: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene) {}

  create() {
    this.ensureProceduralTextures();
    for (const item of desertConfig.decor) {
      if (item.type === 'cactus') {
        this.images.push(this.scene.add.image(item.x, item.y, 'desertCactusLarge')
          .setOrigin(0.5, 0.96).setScale(item.scale).setDepth(item.y));
        continue;
      }
      const texture = item.type === 'rocks' ? 'desert-rocks-procedural' : 'desert-dry-grass-procedural';
      this.images.push(this.scene.add.image(item.x, item.y, texture).setOrigin(0.5, 1).setScale(item.scale).setDepth(item.y));
    }
    return this;
  }

  private ensureProceduralTextures() {
    if (!this.scene.textures.exists('desert-rocks-procedural')) {
      const rocks = this.scene.make.graphics({}, false);
      rocks.fillStyle(0x6b4328, 0.18).fillEllipse(64, 64, 112, 28);
      rocks.fillStyle(0xb8783d, 1).lineStyle(3, 0x81502e, 0.7);
      rocks.fillEllipse(40, 48, 54, 38).strokeEllipse(40, 48, 54, 38);
      rocks.fillStyle(0xd09a55, 1).fillEllipse(86, 53, 68, 45).strokeEllipse(86, 53, 68, 45);
      rocks.generateTexture('desert-rocks-procedural', 128, 72);
      rocks.destroy();
    }
    if (!this.scene.textures.exists('desert-dry-grass-procedural')) {
      const grass = this.scene.make.graphics({}, false).lineStyle(5, 0x8a672e, 0.9);
      for (let offset = -4; offset <= 4; offset += 2) {
        grass.lineBetween(32, 64, 32 + offset * 5, 64 - (38 - Math.abs(offset) * 3));
      }
      grass.generateTexture('desert-dry-grass-procedural', 64, 64);
      grass.destroy();
    }
  }

  destroy() {
    this.images.forEach(image => image.destroy());
  }
}

export function createDesertColliderGroup(scene: Phaser.Scene, obstacles: readonly CollisionRect[]) {
  const group = scene.physics.add.staticGroup();
  obstacles.forEach(rect => {
    const zone = scene.add.rectangle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height, 0xffffff, 0);
    scene.physics.add.existing(zone, true);
    group.add(zone);
  });
  return group;
}

