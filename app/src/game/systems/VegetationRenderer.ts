import Phaser from 'phaser';
import { vegetationAnimationConfig, vegetationTypesConfig, type CollisionRect, type VegetationInstanceConfig } from '../../config';
import { vegetationCollision, vegetationDepth } from './vegetationGeometry';
import { vegetationAnimationKey, vegetationPlayback } from './vegetationAnimation';
import { createWorldVegetationInstances } from './vegetationPlacement';

export type VegetationRenderResult = {
  obstacles: CollisionRect[];
  colliderGroup: Phaser.Physics.Arcade.StaticGroup;
};

export type VegetationRenderable = {
  object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  animated: boolean;
};

export function createVegetationRenderable(
  scene: Phaser.Scene,
  instance: VegetationInstanceConfig,
  animation = true,
): VegetationRenderable {
  const type = vegetationTypesConfig[instance.type];
  const scale = type.scale * (instance.scale ?? 1);
  const playback = vegetationPlayback(instance, type);
  if (playback.enabled && animation) {
    const animationKey = vegetationAnimationKey(type);
    if (!scene.anims.exists(animationKey)) {
      scene.anims.create({
        key: animationKey,
        frames: vegetationAnimationConfig.cycle.map(frame => ({ key: type.animation.sheet, frame })),
        frameRate: type.animation.frameRate,
        repeat: -1,
      });
    }
    const sprite = scene.add.sprite(instance.x, instance.y, type.animation.sheet, 0)
      .setOrigin(type.anchor.x, type.anchor.y)
      .setScale(scale * type.animation.renderScale)
      .setDepth(vegetationDepth(instance.y));
    sprite.play({ key: animationKey, startFrame: playback.startFrame });
    sprite.anims.timeScale = playback.timeScale;
    return { object: sprite, animated: true };
  }
  return {
    object: scene.add.image(instance.x, instance.y, type.texture)
      .setOrigin(type.anchor.x, type.anchor.y)
      .setScale(scale)
      .setDepth(vegetationDepth(instance.y)),
    animated: false,
  };
}

export function setVegetationRenderableVisible(
  object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics,
  animated: boolean,
  visible: boolean,
) {
  if (object.visible === visible) return;
  object.setVisible(visible).setActive(visible);
  if (animated && object instanceof Phaser.GameObjects.Sprite) {
    if (visible) object.anims.resume(); else object.anims.pause();
  }
}

export class VegetationRenderer {
  private renderables: { object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; animated: boolean }[] = [];
  private lastCullAt = -Infinity;

  constructor(private scene: Phaser.Scene, private options: { animation?: boolean } = {}) {}

  create(): VegetationRenderResult {
    const colliderGroup = this.scene.physics.add.staticGroup();
    const obstacles = createWorldVegetationInstances().map(instance => {
      this.renderables.push(createVegetationRenderable(this.scene, instance, this.options.animation !== false));

      const collision = vegetationCollision(instance);
      const zone = this.scene.add.rectangle(
        collision.x + collision.width / 2,
        collision.y + collision.height / 2,
        collision.width,
        collision.height,
        0xffffff,
        0,
      );
      this.scene.physics.add.existing(zone, true);
      colliderGroup.add(zone);
      return collision;
    });
    return { obstacles, colliderGroup };
  }

  updateCulling(view: { x: number; y: number; width: number; height: number }, now: number) {
    if (now - this.lastCullAt < 250) return;
    this.lastCullAt = now;
    const margin = 320;
    this.renderables.forEach(({ object, animated }) => {
      const visible = object.x >= view.x - margin && object.x <= view.x + view.width + margin
        && object.y >= view.y - margin && object.y <= view.y + view.height + margin;
      setVegetationRenderableVisible(object, animated, visible);
    });
  }

  destroy() { this.renderables = []; }
}
