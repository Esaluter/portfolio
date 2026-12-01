import { vegetationTypesConfig, type CollisionRect, type VegetationInstanceConfig } from '../../config';

export function vegetationCollision(instance: VegetationInstanceConfig): CollisionRect {
  const type = vegetationTypesConfig[instance.type];
  const multiplier = instance.scale ?? 1;
  const width = type.collision.width * multiplier;
  const height = type.collision.height * multiplier;
  return {
    x: instance.x + type.collision.offsetX * multiplier - width / 2,
    y: instance.y + type.collision.offsetY * multiplier - height / 2,
    width,
    height,
  };
}

export function vegetationDepth(baseY: number) {
  return baseY;
}
