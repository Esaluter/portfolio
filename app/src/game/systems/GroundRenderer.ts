import Phaser from 'phaser';
import { groundMapConfig, surfaceTypesConfig, type GroundRegionConfig } from '../../config';
import { createGroundLayout } from './groundLayout';

const TILE_OVERLAP = 1;

export class GroundRenderer {
  private regions = new Map<string, { container: Phaser.GameObjects.Container; textures: string; clip?: Phaser.Display.Masks.GeometryMask }>();

  constructor(private scene: Phaser.Scene, private target: Phaser.GameObjects.Container) {}

  create() {
    groundMapConfig.regions.forEach((region, index) => {
      const surface = surfaceTypesConfig[region.surface];
      if (!this.scene.textures.exists(surface.baseTexture)) return;
      const textures = surface.variants.filter(variant => this.scene.textures.exists(variant.texture)).map(variant => variant.texture).join(',');
      const previous = this.regions.get(region.id);
      if (previous?.textures === textures) return;
      previous?.container.destroy(true);
      (previous?.clip?.geometryMask as Phaser.GameObjects.Graphics | undefined)?.destroy();
      previous?.clip?.destroy();
      const clip = region.clipPoints ? this.createClip(region.clipPoints) : undefined;
      // A GeometryMask on every tile redraws the same stencil dozens of times per
      // frame. Mask the static region container once; its children keep the exact
      // same clipping geometry with a single stencil pass.
      const regionTarget = this.scene.add.container(0, 0).setDepth(index);
      if (clip) regionTarget.setMask(clip);
      this.target.add(regionTarget);
      this.regions.set(region.id, { container: regionTarget, textures, clip });
      if (surface.renderMode === 'tile-sprite') {
        regionTarget.add(this.scene.add.tileSprite(
          region.x,
          region.y,
          region.width,
          region.height,
          surface.baseTexture,
        ).setOrigin(0).setTint(surface.tint).setAlpha(region.alpha ?? 1)
          .setTileScale(surface.tileScale ?? 1)
          .setTilePosition(region.x, region.y));
      } else createGroundLayout(region, surface).forEach(tile => {
        const frame = this.ensureFrame(surface.baseTexture, tile.cropX, tile.cropY, tile.cropSize);
        const image = this.scene.add.image(tile.x, tile.y, surface.baseTexture, frame)
          .setOrigin(0)
          .setTint(surface.tint)
          .setFlip(tile.flipX, tile.flipY)
          .setScale((tile.size + TILE_OVERLAP) / tile.cropSize)
          .setAlpha(region.alpha ?? 1);
        regionTarget.add(image);
        const variant = surface.variants.find(candidate => candidate.texture === tile.texture);
        if (variant?.overlayAlpha && this.scene.textures.exists(variant.texture)) {
          const overlayFrame = this.ensureFrame(variant.texture, tile.cropX, tile.cropY, tile.cropSize);
          const overlay = this.scene.add.image(tile.x, tile.y, variant.texture, overlayFrame)
            .setOrigin(0)
            .setFlip(tile.flipX, tile.flipY)
            .setAlpha(variant.overlayAlpha * (region.alpha ?? 1))
            .setScale((tile.size + TILE_OVERLAP) / tile.cropSize);
          regionTarget.add(overlay);
        }
      });
      if (region.details && region.clipPoints) this.createDetails(region, regionTarget);
      if (region.showBoundary) {
        const boundary = this.scene.add.rectangle(region.x, region.y, region.width, region.height)
          .setOrigin(0)
          .setFillStyle(0x000000, 0)
          .setStrokeStyle(2, 0xe5f3c5, 0.42);
        this.target.add(boundary);
      }
    });
    this.target.sort('depth');
  }

  destroy() {
    for (const { clip } of this.regions.values()) {
      (clip?.geometryMask as Phaser.GameObjects.Graphics | undefined)?.destroy();
      clip?.destroy();
    }
    this.regions.clear();
  }

  private createClip(points: readonly { x: number; y: number }[]) {
    const graphics = this.scene.make.graphics({}, false).fillStyle(0xffffff, 1);
    graphics.beginPath();
    graphics.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach(point => graphics.lineTo(point.x, point.y));
    graphics.closePath();
    graphics.fillPath();
    return graphics.createGeometryMask();
  }

  private createDetails(region: GroundRegionConfig, target: Phaser.GameObjects.Container) {
    if (!region.details) return;
    let state = region.details.seed >>> 0;
    const random = () => {
      state += 0x6d2b79f5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
    };
    const details = this.scene.add.graphics();
    const place = (count: number, draw: (x: number, y: number, randomValue: number) => void) => {
      for (let index = 0; index < count; index += 1) {
        draw(region.x + random() * region.width, region.y + random() * region.height, random());
      }
    };
    place(region.details.flowers, (x, y, value) => {
      details.fillStyle(value > 0.5 ? 0xf4e9b2 : 0xe7b8cb, 0.62);
      details.fillCircle(x, y, 2.2 + value * 1.7);
    });
    place(region.details.grassTufts, (x, y, value) => {
      details.lineStyle(1.2, value > 0.5 ? 0x789d52 : 0x91aa5f, 0.5);
      details.lineBetween(x, y + 4, x - 2, y - 4 - value * 3);
      details.lineBetween(x, y + 4, x + 3, y - 3 - value * 4);
    });
    target.add(details);
  }

  private ensureFrame(textureKey: string, x: number, y: number, size: number) {
    const frameName = `ground-${x}-${y}-${size}`;
    const texture = this.scene.textures.get(textureKey);
    if (!texture.has(frameName)) texture.add(frameName, 0, x, y, size, size);
    return frameName;
  }
}
