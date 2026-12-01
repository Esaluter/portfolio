import Phaser from 'phaser';
import type { CollisionRect } from '../../config';

export function createCottageColliderGroup(scene: Phaser.Scene, collision: CollisionRect) {
  const group = scene.physics.add.staticGroup();
  const zone = scene.add.rectangle(
    collision.x + collision.width / 2,
    collision.y + collision.height / 2,
    collision.width,
    collision.height,
    0xffffff,
    0,
  );
  scene.physics.add.existing(zone, true);
  group.add(zone);
  return group;
}
