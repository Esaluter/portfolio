import Phaser from 'phaser';
import { assetsConfig, riverWaterConfig, surfaceTypesConfig, waterPreviewConfig } from '../../config';
import { preloadWaterTextures } from '../systems/assetLoader';
import { WaterMaterial } from '../systems/waterMaterial';

export class WaterPreviewScene extends Phaser.Scene {
  private water?: WaterMaterial;

  constructor() { super('water-preview'); }

  preload() {
    const grass = surfaceTypesConfig.grass.baseTexture;
    if (!this.textures.exists(grass)) this.load.image(grass, assetsConfig.ground[grass]);
    preloadWaterTextures(this);
  }

  create() {
    const world = waterPreviewConfig.world;
    const surface = waterPreviewConfig.surface;
    this.cameras.main.setBounds(0, 0, world.width, world.height).centerOn(world.width / 2, world.height / 2);
    this.add.tileSprite(world.width / 2, world.height / 2, world.width, world.height, surfaceTypesConfig.grass.baseTexture)
      .setTint(surfaceTypesConfig.grass.tint).setDepth(-5);
    this.add.rectangle(surface.x + surface.width / 2 + 12, surface.y + surface.height / 2 + 16, surface.width, surface.height, 0x173d32, 0.32)
      .setDepth(-2);
    this.water = new WaterMaterial(this, riverWaterConfig, surface).create();
    this.add.rectangle(surface.x, surface.y, surface.width, surface.height)
      .setOrigin(0).setFillStyle(0x000000, 0).setStrokeStyle(3, 0xd7f3dc, 0.62).setDepth(4);
    this.add.text(230, 104, 'LIVING WATER', {
      fontFamily: 'Georgia, serif', fontSize: '44px', color: '#efffe8', letterSpacing: 7,
    }).setDepth(6);
    this.add.text(234, 154, 'FOREST RIVER MATERIAL  /  FLOW → SOUTH-EAST', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#d4f6df', letterSpacing: 2,
    }).setDepth(6);
    this.add.text(190, 875, 'BASE TEXTURE  +  CURRENT DETAILS  +  HIGHLIGHTS', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#e8f6d8', letterSpacing: 2,
    }).setDepth(6);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
      this.water?.destroy();
    });
  }

  update(time: number) {
    this.water?.update(time);
  }

  private applyZoom() {
    const world = waterPreviewConfig.world;
    const zoom = Math.max(this.scale.width / world.width, this.scale.height / world.height);
    this.cameras.main.setZoom(zoom).centerOn(world.width / 2, world.height / 2);
  }
}
