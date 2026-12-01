import Phaser from 'phaser';
import { bridgeConfig } from '../../config';

export class BridgeRenderer {
  private images: Phaser.GameObjects.Image[] = [];
  private maskGraphics?: Phaser.GameObjects.Graphics;
  private nearRailMask?: Phaser.Display.Masks.GeometryMask;

  constructor(private scene: Phaser.Scene) {}

  create() {
    // The complete bridge is one background image: the deck can never cover the player.
    const base = this.scene.add.image(bridgeConfig.x, bridgeConfig.y, bridgeConfig.texture)
      .setOrigin(0.5)
      .setScale(bridgeConfig.scale)
      .setRotation(bridgeConfig.rotation)
      .setDepth(bridgeConfig.y - 110);

    // The foreground is another perfectly aligned copy, revealed only through a
    // source-space mask following the curved near beam and its posts. Unlike a
    // rectangular crop, this cannot repeat the deck over the raccoon's body.
    const left = bridgeConfig.x - bridgeConfig.visual.sourceWidth * bridgeConfig.scale / 2;
    const top = bridgeConfig.y - bridgeConfig.visual.sourceHeight * bridgeConfig.scale / 2;
    const maskGraphics = this.scene.make.graphics({}, false).fillStyle(0xffffff, 1);
    bridgeConfig.visual.nearRailMaskPolygons.forEach(polygon => {
      maskGraphics.beginPath();
      maskGraphics.moveTo(left + polygon[0].x * bridgeConfig.scale, top + polygon[0].y * bridgeConfig.scale);
      polygon.slice(1).forEach(point => maskGraphics.lineTo(
        left + point.x * bridgeConfig.scale,
        top + point.y * bridgeConfig.scale,
      ));
      maskGraphics.closePath();
      maskGraphics.fillPath();
    });
    const nearRailMask = maskGraphics.createGeometryMask();
    const nearRail = this.scene.add.image(bridgeConfig.x, bridgeConfig.y, bridgeConfig.texture)
      .setOrigin(0.5)
      .setScale(bridgeConfig.scale)
      .setRotation(bridgeConfig.rotation)
      .setDepth(bridgeConfig.visual.nearRailDepthY)
      .setMask(nearRailMask);
    this.images = [base, nearRail];
    this.maskGraphics = maskGraphics;
    this.nearRailMask = nearRailMask;
    return this;
  }

  destroy() {
    this.images.forEach(image => image.destroy());
    this.nearRailMask?.destroy();
    this.maskGraphics?.destroy();
  }
}
