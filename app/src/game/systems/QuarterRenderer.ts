import Phaser from 'phaser';
import { buildQuarterDecorCollisions, quarterConfig, worldLocationPadsConfig, type CollisionRect, type Point, type QuarterDecorConfig } from '../../config';

const GRAVEL_TEXTURE = 'world-gravel-seamless';
const GRAVEL_TILE_SIZE = 256;

function drawPolygon(graphics: Phaser.GameObjects.Graphics, points: readonly Point[]) {
  graphics.beginPath();
  graphics.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach(point => graphics.lineTo(point.x, point.y));
  graphics.closePath();
  graphics.fillPath();
}

function drawOrganicSurface(graphics: Phaser.GameObjects.Graphics, points: readonly Point[], fill: number, edge: number) {
  graphics.fillStyle(edge, 1);
  drawPolygon(graphics, points);
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const steps = Math.max(1, Math.ceil(distance / 24));
    for (let step = 0; step <= steps; step += 1) {
      const ratio = step / steps;
      graphics.fillCircle(start.x + (end.x - start.x) * ratio, start.y + (end.y - start.y) * ratio, 13 + (step % 3) * 2);
    }
  }
  graphics.fillStyle(fill, 1);
  drawPolygon(graphics, points);
}

export class QuarterGroundRenderer {
  private displays: Phaser.GameObjects.GameObject[] = [];
  private maskGraphics: Phaser.GameObjects.Graphics[] = [];
  private masks: Phaser.Display.Masks.GeometryMask[] = [];

  constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Container) {}

  create() {
    this.ensureGravelTexture();
    this.createTexturedSurface(
      [quarterConfig.arcadePad.points, quarterConfig.plaza.points, quarterConfig.warehousePad.points],
      { x: 3680, y: 940, width: 1160, height: 1040 },
      quarterConfig.plaza.seed,
    );
    worldLocationPadsConfig.forEach(pad => this.createTexturedSurface(
      [pad.points], this.boundsFor(pad.points), pad.seed,
    ));
    return this;
  }

  private ensureGravelTexture() {
    if (this.scene.textures.exists(GRAVEL_TEXTURE)) return;
    const graphics = this.scene.make.graphics({}, false);
    graphics.fillStyle(0xb3a58d, 1).fillRect(0, 0, GRAVEL_TILE_SIZE, GRAVEL_TILE_SIZE);
    let state = quarterConfig.plaza.seed >>> 0;
    const random = () => {
      state += 0x6d2b79f5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    };
    const wrapEllipse = (x: number, y: number, width: number, height: number, color: number, alpha: number) => {
      for (const offsetX of [-GRAVEL_TILE_SIZE, 0, GRAVEL_TILE_SIZE]) {
        for (const offsetY of [-GRAVEL_TILE_SIZE, 0, GRAVEL_TILE_SIZE]) {
          graphics.fillStyle(color, alpha).fillEllipse(x + offsetX, y + offsetY, width, height);
        }
      }
    };
    for (let index = 0; index < 36; index += 1) {
      const x = random() * GRAVEL_TILE_SIZE;
      const y = random() * GRAVEL_TILE_SIZE;
      wrapEllipse(x, y, 38 + random() * 46, 18 + random() * 30, random() > 0.5 ? 0xc7baa1 : 0x91836f, 0.09);
    }
    const palette = [0xd1c1a5, 0xb8a98f, 0x8f8372, 0xa99a82, 0xd7c7ac];
    for (let index = 0; index < 150; index += 1) {
      const x = random() * GRAVEL_TILE_SIZE;
      const y = random() * GRAVEL_TILE_SIZE;
      const width = 3 + random() * 10;
      const height = 2 + random() * 5;
      wrapEllipse(x + 1, y + 1.5, width + 1, height + 1, 0x4e4a45, 0.22);
      wrapEllipse(x, y, width, height, palette[Math.floor(random() * palette.length)], 0.78);
      wrapEllipse(x - width * 0.16, y - height * 0.2, Math.max(1.2, width * 0.38), Math.max(1, height * 0.32), 0xe4d9c4, 0.38);
    }
    graphics.generateTexture(GRAVEL_TEXTURE, GRAVEL_TILE_SIZE, GRAVEL_TILE_SIZE);
    graphics.destroy();
  }

  private createTexturedSurface(polygons: readonly (readonly Point[])[], bounds: { x: number; y: number; width: number; height: number }, seed: number) {
    const edge = this.scene.add.graphics();
    polygons.forEach(points => drawOrganicSurface(edge, points, 0xb3a58d, 0x897a66));
    const maskGraphic = this.scene.make.graphics({}, false).fillStyle(0xffffff, 1);
    polygons.forEach(points => drawPolygon(maskGraphic, points));
    const mask = maskGraphic.createGeometryMask();
    const texture = this.scene.add.tileSprite(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
      bounds.width,
      bounds.height,
      GRAVEL_TEXTURE,
    ).setTilePosition(seed % GRAVEL_TILE_SIZE, (seed >>> 4) % GRAVEL_TILE_SIZE).setMask(mask);
    this.target.add([edge, texture]);
    this.displays.push(edge, texture);
    this.maskGraphics.push(maskGraphic);
    this.masks.push(mask);
  }

  private boundsFor(points: readonly Point[]) {
    const xs = points.map(point => point.x);
    const ys = points.map(point => point.y);
    const padding = 24;
    const x = Math.min(...xs) - padding;
    const y = Math.min(...ys) - padding;
    return { x, y, width: Math.max(...xs) - x + padding, height: Math.max(...ys) - y + padding };
  }

  destroy() {
    this.displays.forEach(display => display.destroy());
    this.masks.forEach(mask => mask.destroy());
    this.maskGraphics.forEach(graphics => graphics.destroy());
  }
}

export class QuarterDecorRenderer {
  private graphics: Phaser.GameObjects.Graphics[] = [];

  constructor(private scene: Phaser.Scene) {}

  create() {
    quarterConfig.decor.forEach(config => {
      const graphics = this.scene.add.graphics().setPosition(config.x, config.y).setScale(config.scale).setDepth(config.y);
      this.draw(graphics, config);
      this.graphics.push(graphics);
    });
    return this;
  }

  private draw(graphics: Phaser.GameObjects.Graphics, config: QuarterDecorConfig) {
    if (config.type === 'lamp') {
      graphics.fillStyle(0x263126, 0.22).fillEllipse(0, 4, 34, 12);
      graphics.fillStyle(0x5a4936, 1).fillRect(-4, -54, 8, 58);
      graphics.fillStyle(0x2e322c, 1).fillRect(-7, -58, 14, 7);
      graphics.fillStyle(0xffd57b, 0.18).fillCircle(0, -68, 24);
      graphics.fillStyle(0xffcf68, 1).lineStyle(3, 0x513d2e, 1).fillCircle(0, -68, 10).strokeCircle(0, -68, 10);
      graphics.fillStyle(0x684c33, 1).fillTriangle(-10, -77, 10, -77, 0, -88);
      return;
    }
    if (config.type === 'bench') {
      graphics.fillStyle(0x263126, 0.2).fillEllipse(0, 5, 116, 22);
      graphics.fillStyle(0x765235, 1).lineStyle(3, 0x4b3829, 1).fillRoundedRect(-50, -22, 100, 14, 4).strokeRoundedRect(-50, -22, 100, 14, 4);
      graphics.fillStyle(0x93683f, 1).fillRoundedRect(-50, -5, 100, 13, 4);
      graphics.fillStyle(0x4b3829, 1).fillRect(-38, 7, 7, 12).fillRect(31, 7, 7, 12);
      return;
    }
    if (config.type === 'flowerbed') {
      graphics.fillStyle(0x314f2f, 0.24).fillEllipse(0, 5, 92, 34);
      graphics.fillStyle(0x557b43, 1).lineStyle(4, 0x7d6847, 0.9).fillEllipse(0, 0, 82, 29).strokeEllipse(0, 0, 82, 29);
      [[-24, -4], [-8, 3], [10, -5], [26, 4], [0, -9]].forEach(([x, y], index) => {
        graphics.fillStyle(index % 2 ? 0xf4d18b : 0xe8a6a5, 1).fillCircle(x, y, 5);
        graphics.fillStyle(0xffedb0, 1).fillCircle(x, y, 2);
      });
      return;
    }
    graphics.fillStyle(0x263126, 0.2).fillEllipse(0, 4, 62, 20);
    graphics.fillStyle(0x858579, 1).lineStyle(3, 0x65675f, 1).fillRoundedRect(-27, -18, 54, 28, 11).strokeRoundedRect(-27, -18, 54, 28, 11);
    graphics.fillStyle(0xb2af9d, 0.55).fillEllipse(-7, -11, 25, 8);
  }

  destroy() { this.graphics.forEach(graphics => graphics.destroy()); }
}

export function createQuarterDecorColliderGroup(scene: Phaser.Scene, obstacles: readonly CollisionRect[]) {
  const group = scene.physics.add.staticGroup();
  obstacles.forEach(rect => {
    const zone = scene.add.rectangle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height, 0xffffff, 0);
    scene.physics.add.existing(zone, true);
    group.add(zone);
  });
  return group;
}

export { buildQuarterDecorCollisions };
