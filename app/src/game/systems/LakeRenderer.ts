import Phaser from 'phaser';
import { lakeConfig, lakeWaterConfig } from '../../config';
import { expandLakeOutline, lakeBounds, smoothLakeOutline } from './lakeGeometry';
import { WaterMaterial } from './waterMaterial';

export class LakeRenderer {
  private graphics: Phaser.GameObjects.Graphics[] = [];
  private masks: Phaser.Display.Masks.GeometryMask[] = [];
  private sprites: Phaser.GameObjects.TileSprite[] = [];
  private material?: WaterMaterial;

  constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Container) {}

  create() {
    return this.createBanks().createWater();
  }

  createBanks() {
    this.createBank(lakeConfig.bank.softEdge, 0.22, lakeConfig.bank.softEdgeTint);
    this.createBank(lakeConfig.bank.wetEarth, 0.52, lakeConfig.bank.wetEarthTint);
    return this;
  }

  createWater() {
    const mask = this.createMask(0);
    const layers = lakeWaterConfig.layers.map(layer => ({ ...layer, direction: lakeConfig.flowDirection }));
    this.material = new WaterMaterial(
      this.scene,
      { ...lakeWaterConfig, layers },
      lakeBounds(lakeConfig.points),
      { target: this.target, mask },
    ).create();
    return this;
  }

  update(elapsedMs: number) { this.material?.update(elapsedMs); }

  destroy() {
    this.material?.destroy();
    this.sprites.forEach(sprite => sprite.destroy());
    this.masks.forEach(mask => mask.destroy());
    this.graphics.forEach(graphics => graphics.destroy());
    this.sprites = [];
    this.masks = [];
    this.graphics = [];
  }

  private createBank(expansion: number, alpha: number, tint: number) {
    const bounds = lakeBounds(lakeConfig.points, expansion);
    const sprite = this.scene.add.tileSprite(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
      bounds.width,
      bounds.height,
      'packed-earth',
    ).setAlpha(alpha).setTint(tint).setMask(this.createMask(expansion));
    this.target.add(sprite);
    this.sprites.push(sprite);
  }

  private createMask(expansion: number) {
    const outline = expandLakeOutline(smoothLakeOutline(lakeConfig.points), expansion);
    const graphics = this.scene.make.graphics({}, false);
    graphics.fillStyle(0xffffff, 1);
    graphics.beginPath();
    graphics.moveTo(outline[0].x, outline[0].y);
    outline.slice(1).forEach(point => graphics.lineTo(point.x, point.y));
    graphics.closePath();
    graphics.fillPath();
    const mask = graphics.createGeometryMask();
    this.graphics.push(graphics);
    this.masks.push(mask);
    return mask;
  }
}
