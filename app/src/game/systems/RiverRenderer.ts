import Phaser from 'phaser';
import { riverWaterConfig, riversConfig, type RiverConfig, type WaterLayerConfig } from '../../config';
import { WaterMaterial } from './waterMaterial';
import { buildRiverOutline, riverBounds, riverFlowSections, sampleRiver, type RiverSample } from './riverGeometry';

export class RiverRenderer {
  private graphics: Phaser.GameObjects.Graphics[] = [];
  private masks: Phaser.Display.Masks.GeometryMask[] = [];
  private materials: WaterMaterial[] = [];
  private bankSprites: Phaser.GameObjects.TileSprite[] = [];

  constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Container) {}

  create() {
    riversConfig.forEach(config => this.createRiver(config));
    return this;
  }

  update(elapsedMs: number) {
    this.materials.forEach(material => material.update(elapsedMs));
  }

  destroy() {
    this.materials.forEach(material => material.destroy());
    this.bankSprites.forEach(sprite => sprite.destroy());
    this.masks.forEach(mask => mask.destroy());
    this.graphics.forEach(graphics => graphics.destroy());
    this.materials = [];
    this.bankSprites = [];
    this.masks = [];
    this.graphics = [];
  }

  private createRiver(config: RiverConfig) {
    const samples = sampleRiver(config);
    this.createBankBand(samples, config.bank.softEdge, 0.34, config.bank.softEdgeTint, config.roundStart ?? true, config.roundEnd ?? true);
    this.createBankBand(samples, config.bank.wetEarth, 0.88, config.bank.wetEarthTint, config.roundStart ?? true, config.roundEnd ?? true);

    const fullWaterMask = this.createMask(samples, 0, config.roundStart ?? true, config.roundEnd ?? true);
    const first = samples[0];
    const last = samples.at(-1)!;
    const length = Math.hypot(last.x - first.x, last.y - first.y) || 1;
    const overallDirection = { x: (last.x - first.x) / length, y: (last.y - first.y) / length };
    const base = riverWaterConfig.layers.find(layer => layer.id === 'base')!;
    this.createMaterial(config.id, samples, [{ ...base, direction: overallDirection }], fullWaterMask);

    const sections = riverFlowSections(samples, config.flowSections);
    const sectionMasks = sections.map(section => this.createMask(section.samples));
    (['flow', 'highlights'] as const).forEach(layerId => {
      const source = riverWaterConfig.layers.find(layer => layer.id === layerId)!;
      sections.forEach((section, index) => {
        this.createMaterial(
          `${config.id}-${layerId}-${index}`,
          section.samples,
          [{ ...source, direction: section.direction }],
          sectionMasks[index],
        );
      });
    });
  }

  private createBankBand(samples: readonly RiverSample[], expansion: number, alpha: number, tint: number, roundStart: boolean, roundEnd: boolean) {
    const mask = this.createMask(samples, expansion, roundStart, roundEnd, !roundEnd);
    const bounds = riverBounds(samples, expansion);
    const sprite = this.scene.add.tileSprite(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
      bounds.width,
      bounds.height,
      'packed-earth',
    ).setAlpha(alpha).setTint(tint).setMask(mask);
    this.target.add(sprite);
    this.bankSprites.push(sprite);
  }

  private createMaterial(id: string, samples: readonly RiverSample[], layers: readonly WaterLayerConfig[], mask: Phaser.Display.Masks.GeometryMask) {
    const material = new WaterMaterial(
      this.scene,
      { id, tileSize: riverWaterConfig.tileSize, layers },
      riverBounds(samples),
      { target: this.target, mask },
    ).create();
    this.materials.push(material);
  }

  private createMask(samples: readonly RiverSample[], expansion = 0, roundStart = false, roundEnd = false, taperEnd = false) {
    const outline = buildRiverOutline(samples, expansion, taperEnd);
    const graphics = this.scene.make.graphics({}, false);
    graphics.fillStyle(0xffffff, 1);
    if (outline.length) {
      graphics.beginPath();
      graphics.moveTo(outline[0].x, outline[0].y);
      outline.slice(1).forEach(point => graphics.lineTo(point.x, point.y));
      graphics.closePath();
      graphics.fillPath();
      const start = samples[0];
      const end = samples.at(-1)!;
      if (roundStart) graphics.fillCircle(start.x, start.y, start.radius + expansion);
      if (roundEnd) graphics.fillCircle(end.x, end.y, end.radius + expansion);
    }
    const mask = graphics.createGeometryMask();
    this.graphics.push(graphics);
    this.masks.push(mask);
    return mask;
  }
}
