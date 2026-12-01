import type { CollisionRect, WorkshopConfig } from '../../config';

export function workshopCollision(config: WorkshopConfig): CollisionRect {
  return {
    x: config.x + config.collision.offsetX,
    y: config.y + config.collision.offsetY,
    width: config.collision.width,
    height: config.collision.height,
  };
}
