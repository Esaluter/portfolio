import Phaser from 'phaser';
import type { WaterLayerConfig, WaterMaterialConfig } from '../../config';

export type WaterOffset = { x: number; y: number };

function wrap(value: number, period: number) {
  return ((value % period) + period) % period;
}

export function waterLayerOffset(layer: WaterLayerConfig, elapsedMs: number, tileSize: number): WaterOffset {
  const seconds = elapsedMs / 1000;
  return {
    x: wrap(layer.direction.x * layer.speed * seconds, tileSize),
    y: wrap(layer.direction.y * layer.speed * seconds, tileSize),
  };
}

export type WaterMaterialBounds = { x: number; y: number; width: number; height: number };
export type WaterMaterialOptions = {
  target?: Phaser.GameObjects.Container;
  mask?: Phaser.Display.Masks.GeometryMask;
};

export function waterBoundsVisible(bounds: WaterMaterialBounds, view: WaterMaterialBounds, margin = 160) {
  return bounds.x < view.x + view.width + margin && bounds.x + bounds.width > view.x - margin
    && bounds.y < view.y + view.height + margin && bounds.y + bounds.height > view.y - margin;
}

export class WaterMaterial {
  private sprites: { config: WaterLayerConfig; sprite: Phaser.GameObjects.TileSprite }[] = [];
  private visible = true;

  constructor(
    private scene: Phaser.Scene,
    private config: WaterMaterialConfig,
    private bounds: WaterMaterialBounds,
    private options: WaterMaterialOptions = {},
  ) {}

  create() {
    this.sprites = this.config.layers.map((layer, index) => {
      const sprite = this.scene.add.tileSprite(
        this.bounds.x + this.bounds.width / 2,
        this.bounds.y + this.bounds.height / 2,
        this.bounds.width,
        this.bounds.height,
        layer.texture,
      ).setAlpha(layer.alpha).setDepth(index);
      if (this.options.mask) sprite.setMask(this.options.mask);
      this.options.target?.add(sprite);
      return { config: layer, sprite };
    });
    return this;
  }

  update(elapsedMs: number) {
    const nextVisible = waterBoundsVisible(this.bounds, this.scene.cameras.main.worldView);
    if (nextVisible !== this.visible) {
      this.visible = nextVisible;
      this.sprites.forEach(({ sprite }) => sprite.setVisible(nextVisible));
    }
    if (!nextVisible) return;
    this.sprites.forEach(({ config, sprite }) => {
      const offset = waterLayerOffset(config, elapsedMs, this.config.tileSize);
      sprite.setTilePosition(-offset.x, -offset.y);
    });
  }

  destroy() {
    this.sprites.forEach(({ sprite }) => sprite.destroy());
    this.sprites = [];
  }
}
