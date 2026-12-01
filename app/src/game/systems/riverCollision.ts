import Phaser from 'phaser';
import type { CollisionRect } from '../../config';
import type { RiverSample } from './riverGeometry';

/** Compact AABB chain for Arcade physics and A*. It is independent from masks/materials. */
function subtractPassage(rect: CollisionRect, passage: CollisionRect): CollisionRect[] {
  const left = Math.max(rect.x, passage.x);
  const top = Math.max(rect.y, passage.y);
  const right = Math.min(rect.x + rect.width, passage.x + passage.width);
  const bottom = Math.min(rect.y + rect.height, passage.y + passage.height);
  if (left >= right || top >= bottom) return [rect];
  return [
    { x: rect.x, y: rect.y, width: rect.width, height: top - rect.y },
    { x: rect.x, y: bottom, width: rect.width, height: rect.y + rect.height - bottom },
    { x: rect.x, y: top, width: left - rect.x, height: bottom - top },
    { x: right, y: top, width: rect.x + rect.width - right, height: bottom - top },
  ].filter(piece => piece.width > 1 && piece.height > 1);
}

export function buildRiverCollisionRects(samples: readonly RiverSample[], samplesPerRect = 11, passages: readonly CollisionRect[] = []): CollisionRect[] {
  const rects: CollisionRect[] = [];
  for (let start = 0; start < samples.length - 1; start += samplesPerRect) {
    const chunk = samples.slice(start, Math.min(samples.length, start + samplesPerRect + 1));
    const radius = Math.max(...chunk.map(sample => sample.radius));
    const xs = chunk.map(sample => sample.x);
    const ys = chunk.map(sample => sample.y);
    const x = Math.min(...xs) - radius;
    const y = Math.min(...ys) - radius;
    const rect = {
      x,
      y,
      width: Math.max(...xs) - Math.min(...xs) + radius * 2,
      height: Math.max(...ys) - Math.min(...ys) + radius * 2,
    };
    rects.push(...passages.reduce<CollisionRect[]>((pieces, passage) => pieces.flatMap(piece => subtractPassage(piece, passage)), [rect]));
  }
  return rects;
}

export function createRiverColliderGroup(scene: Phaser.Scene, rects: readonly CollisionRect[]) {
  const group = scene.physics.add.staticGroup();
  rects.forEach(rect => {
    const zone = scene.add.rectangle(
      rect.x + rect.width / 2,
      rect.y + rect.height / 2,
      rect.width,
      rect.height,
      0xffffff,
      0,
    );
    scene.physics.add.existing(zone, true);
    group.add(zone);
  });
  return group;
}
