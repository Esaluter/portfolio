import Phaser from 'phaser';
import { pathsConfig, pathSurfaceTypesConfig, worldConfig } from '../../config';
import { samplePath, type PathSample } from './pathGeometry';
import { buildPathOutline } from './pathMaskGeometry';

type Band = { expansion: number; alpha: number; tint: number };

export class PathRenderer {
  private maskGraphics: Phaser.GameObjects.Graphics[] = [];
  private masks: Phaser.Display.Masks.GeometryMask[] = [];

  constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Container) {}

  create() {
    const region = worldConfig;
    Object.values(pathSurfaceTypesConfig).forEach(surface => {
      const surfacePaths = pathsConfig.filter(path => path.surface === surface.id);
      if (!surfacePaths.length) return;
      const sampleSets = surfacePaths.map(path => samplePath(path));
      const combinedSeed = surfacePaths.reduce((seed, path) => seed ^ path.seed, 0);
      const bands: Band[] = [
        { expansion: 18, alpha: 0.24, tint: surface.edgeTint },
        { expansion: 9, alpha: 0.58, tint: 0xc9a36e },
        { expansion: 0, alpha: 0.96, tint: surface.tint },
      ];
      bands.forEach((band, index) => {
        const graphics = this.buildMask(sampleSets, band.expansion);
        const mask = graphics.createGeometryMask();
        const texture = this.scene.add.tileSprite(
          region.x + region.width / 2,
          region.y + region.height / 2,
          region.width,
          region.height,
          surface.texture,
        ).setAlpha(band.alpha).setTint(band.tint).setMask(mask);
        texture.setTilePosition(combinedSeed % 311, (combinedSeed >>> 3) % 271 + index * 37);
        this.target.add(texture);
        this.maskGraphics.push(graphics);
        this.masks.push(mask);
      });
    });
  }

  destroy() {
    this.masks.forEach(mask => mask.destroy());
    this.maskGraphics.forEach(graphics => graphics.destroy());
    this.masks = [];
    this.maskGraphics = [];
  }

  private buildMask(sampleSets: readonly (readonly PathSample[])[], expansion: number) {
    const graphics = this.scene.make.graphics({}, false);
    graphics.fillStyle(0xffffff, 1);
    sampleSets.forEach(samples => {
      const outline = buildPathOutline(samples, expansion);
      if (!outline.length) return;
      graphics.beginPath();
      graphics.moveTo(outline[0].x, outline[0].y);
      outline.slice(1).forEach(point => graphics.lineTo(point.x, point.y));
      graphics.closePath();
      graphics.fillPath();
      const start = samples[0];
      const end = samples.at(-1)!;
      graphics.fillCircle(start.x, start.y, start.radius + expansion);
      graphics.fillCircle(end.x, end.y, end.radius + expansion);
    });
    return graphics;
  }
}
