import Phaser from 'phaser';
import type { CollisionRect } from '../../config';

export function createLakeColliderGroup(scene: Phaser.Scene, rects: readonly CollisionRect[]) {
  const group = scene.physics.add.staticGroup();
  rects.forEach(rect => {
    const zone = scene.add.rectangle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height, 0xffffff, 0);
    scene.physics.add.existing(zone, true);
    group.add(zone);
  });
  return group;
}
