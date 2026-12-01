import type { CollisionRect, CottageConfig } from '../../config';

export function cottageCollision(config: CottageConfig): CollisionRect {
  return {
    x: config.x + config.collision.offsetX,
    y: config.y + config.collision.offsetY,
    width: config.collision.width,
    height: config.collision.height,
  };
}
