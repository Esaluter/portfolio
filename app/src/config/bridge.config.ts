import type { assetsConfig } from './assets.config';
import type { CollisionRect, Point } from './types';

export type BridgeConfig = {
  id: string;
  texture: keyof typeof assetsConfig.objects;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  passage: CollisionRect;
  visual: {
    sourceWidth: number;
    sourceHeight: number;
    alphaBounds: CollisionRect;
    deckBounds: CollisionRect;
    nearRailCrop: CollisionRect;
    nearRailDepthY: number;
    nearRailMaskPolygons: readonly (readonly Point[])[];
  };
};

export const bridgeConfig: BridgeConfig = {
  id: 'east-meadow-bridge',
  texture: 'meadowBridge',
  x: 3435,
  y: 1510,
  scale: 0.235,
  rotation: 0,
  passage: { x: 3260, y: 1458, width: 350, height: 104 },
  visual: {
    sourceWidth: 1774,
    sourceHeight: 887,
    alphaBounds: { x: 34, y: 180, width: 1721, height: 561 },
    deckBounds: { x: 320, y: 284, width: 1134, height: 286 },
    nearRailCrop: { x: 250, y: 565, width: 1274, height: 176 },
    // Visual foot line of the foreground rail. The deck center remains behind
    // it, while the last few pixels of the southern edge and approach sort in front.
    nearRailDepthY: 1561,
    nearRailMaskPolygons: [
      [
        { x: 250, y: 525 }, { x: 520, y: 548 }, { x: 887, y: 570 },
        { x: 1250, y: 548 }, { x: 1524, y: 525 }, { x: 1524, y: 670 },
        { x: 1250, y: 660 }, { x: 887, y: 690 }, { x: 520, y: 660 },
        { x: 250, y: 670 },
      ],
      // Narrow upper rail: it crosses the raccoon's feet without exposing the deck
      // from the aligned foreground copy.
      [
        { x: 280, y: 520 }, { x: 560, y: 490 }, { x: 887, y: 475 },
        { x: 1215, y: 490 }, { x: 1495, y: 520 }, { x: 1495, y: 555 },
        { x: 1215, y: 540 }, { x: 887, y: 530 }, { x: 560, y: 540 },
        { x: 280, y: 555 },
      ],
      [{ x: 290, y: 450 }, { x: 380, y: 450 }, { x: 390, y: 660 }, { x: 280, y: 660 }],
      [{ x: 570, y: 470 }, { x: 650, y: 470 }, { x: 660, y: 640 }, { x: 560, y: 640 }],
      [{ x: 845, y: 455 }, { x: 925, y: 455 }, { x: 935, y: 665 }, { x: 835, y: 665 }],
      [{ x: 1125, y: 470 }, { x: 1205, y: 470 }, { x: 1215, y: 640 }, { x: 1115, y: 640 }],
      [{ x: 1395, y: 450 }, { x: 1485, y: 450 }, { x: 1495, y: 660 }, { x: 1385, y: 660 }],
    ],
  },
};
