import type { GroundSurfaceId } from './surfaceTypes.config';

export type GroundRegionConfig = {
  id: string;
  surface: GroundSurfaceId;
  x: number;
  y: number;
  width: number;
  height: number;
  seed: number;
  showBoundary: boolean;
  randomOrigin?: { x: number; y: number };
  clipPoints?: readonly { x: number; y: number }[];
  alpha?: number;
  details?: { seed: number; flowers: number; grassTufts: number };
};

export type SurfaceOverlayConfig = {
  id: string;
  surface: GroundSurfaceId;
  points: readonly { x: number; y: number }[];
  width: number;
};

export type GroundBiomeId = 'northern-snow' | 'golden-sands' | 'green-region' | 'dark-forest' | 'southern-jungle';

export const groundMapConfig: { regions: readonly GroundRegionConfig[]; overlays: readonly SurfaceOverlayConfig[] } = {
  regions: [
    {
      id: 'northern-snow-ground',
      surface: 'snow',
      x: -3072,
      y: -4096,
      width: 10240,
      height: 4096,
      seed: 20_261_121,
      showBoundary: false,
      randomOrigin: { x: -3072, y: -4096 },
    },
    {
      id: 'southern-jungle-ground',
      surface: 'jungle',
      x: -3072,
      y: 4096,
      width: 10240,
      height: 2048,
      seed: 20_261_231,
      showBoundary: false,
      randomOrigin: { x: -3072, y: 4096 },
    },
    {
      id: 'dark-forest-ground',
      surface: 'dark-forest',
      x: 5120,
      y: 0,
      width: 2048,
      height: 4096,
      seed: 20_261_232,
      showBoundary: false,
      randomOrigin: { x: 5120, y: 0 },
    },
    {
      id: 'northern-dark-forest-transition',
      surface: 'dark-forest',
      x: 5120,
      y: -512,
      width: 2048,
      height: 512,
      seed: 20_261_233,
      showBoundary: false,
      randomOrigin: { x: 5120, y: 0 },
      clipPoints: [
        { x: 5120, y: 0 }, { x: 5120, y: -132 }, { x: 5420, y: -92 },
        { x: 5760, y: -168 }, { x: 6120, y: -108 }, { x: 6460, y: -182 },
        { x: 6820, y: -116 }, { x: 7168, y: -154 }, { x: 7168, y: 0 },
      ],
    },
    {
      id: 'northern-desert-transition',
      surface: 'desert-sand',
      x: -3072,
      y: -512,
      width: 2560,
      height: 512,
      seed: 20_261_503,
      showBoundary: false,
      randomOrigin: { x: -3072, y: 0 },
      clipPoints: [
        { x: -3072, y: 0 }, { x: -3072, y: -118 }, { x: -2780, y: -86 },
        { x: -2470, y: -154 }, { x: -2140, y: -104 }, { x: -1780, y: -176 },
        { x: -1420, y: -112 }, { x: -1050, y: -162 }, { x: -730, y: -92 },
        { x: -512, y: -126 }, { x: -512, y: 0 },
      ],
    },
    {
      id: 'northern-forest-transition',
      surface: 'grass',
      x: -512,
      y: -512,
      width: 5632,
      height: 512,
      seed: 20_261_026,
      showBoundary: false,
      randomOrigin: { x: 1536, y: 1536 },
      clipPoints: [
        { x: -512, y: 0 }, { x: -512, y: -126 }, { x: -120, y: -92 },
        { x: 320, y: -166 }, { x: 780, y: -108 }, { x: 1260, y: -182 },
        { x: 1760, y: -118 }, { x: 2260, y: -158 }, { x: 2780, y: -96 },
        { x: 3300, y: -174 }, { x: 3820, y: -112 }, { x: 4300, y: -160 },
        { x: 4740, y: -90 }, { x: 5120, y: -132 }, { x: 5120, y: 0 },
      ],
    },
    {
      id: 'expanded-forest-ground',
      surface: 'grass',
      x: -512,
      y: 0,
      width: 5632,
      height: 4096,
      seed: 20_261_026,
      showBoundary: false,
      randomOrigin: { x: 1536, y: 1536 },
    },
    {
      id: 'green-dark-forest-transition',
      surface: 'grass',
      x: 5120,
      y: 0,
      width: 512,
      height: 4096,
      seed: 20_261_234,
      showBoundary: false,
      randomOrigin: { x: 1536, y: 1536 },
      clipPoints: [
        { x: 5120, y: 0 }, { x: 5320, y: 0 }, { x: 5260, y: 420 },
        { x: 5400, y: 860 }, { x: 5280, y: 1320 }, { x: 5440, y: 1800 },
        { x: 5300, y: 2280 }, { x: 5460, y: 2780 }, { x: 5320, y: 3260 },
        { x: 5420, y: 3700 }, { x: 5340, y: 4096 }, { x: 5120, y: 4096 },
      ],
    },
    {
      id: 'southern-forest-transition',
      surface: 'grass',
      x: -512,
      y: 4096,
      width: 5632,
      height: 384,
      seed: 20_261_235,
      showBoundary: false,
      randomOrigin: { x: 1536, y: 1536 },
      clipPoints: [
        { x: -512, y: 4096 }, { x: 5120, y: 4096 }, { x: 5120, y: 4200 },
        { x: 4700, y: 4260 }, { x: 4240, y: 4160 }, { x: 3760, y: 4320 },
        { x: 3260, y: 4200 }, { x: 2740, y: 4340 }, { x: 2200, y: 4190 },
        { x: 1660, y: 4300 }, { x: 1120, y: 4170 }, { x: 560, y: 4320 },
        { x: 40, y: 4200 }, { x: -512, y: 4280 },
      ],
    },
    {
      id: 'golden-sands-core', surface: 'desert-sand',
      x: -3072, y: 0, width: 2560, height: 4096, seed: 20_261_503, showBoundary: false,
      randomOrigin: { x: -3072, y: 0 },
    },
    {
      id: 'desert-green-transition',
      surface: 'desert-sand',
      x: -512,
      y: 0,
      width: 512,
      height: 4096,
      seed: 20_261_236,
      showBoundary: false,
      randomOrigin: { x: -3072, y: 0 },
      clipPoints: [
        { x: -512, y: 0 }, { x: -360, y: 0 }, { x: -300, y: 420 },
        { x: -440, y: 860 }, { x: -280, y: 1320 }, { x: -420, y: 1780 },
        { x: -260, y: 2280 }, { x: -410, y: 2780 }, { x: -290, y: 3260 },
        { x: -430, y: 3700 }, { x: -330, y: 4096 }, { x: -512, y: 4096 },
      ],
    },
    {
      id: 'southern-desert-transition',
      surface: 'desert-sand',
      x: -3072,
      y: 4096,
      width: 2560,
      height: 384,
      seed: 20_261_237,
      showBoundary: false,
      randomOrigin: { x: -3072, y: 0 },
      clipPoints: [
        { x: -3072, y: 4096 }, { x: -512, y: 4096 }, { x: -512, y: 4260 },
        { x: -900, y: 4160 }, { x: -1300, y: 4310 }, { x: -1700, y: 4190 },
        { x: -2120, y: 4330 }, { x: -2540, y: 4180 }, { x: -3072, y: 4280 },
      ],
    },
    {
      id: 'southern-dark-forest-transition',
      surface: 'dark-forest',
      x: 5120,
      y: 4096,
      width: 2048,
      height: 384,
      seed: 20_261_238,
      showBoundary: false,
      randomOrigin: { x: 5120, y: 0 },
      clipPoints: [
        { x: 5120, y: 4096 }, { x: 7168, y: 4096 }, { x: 7168, y: 4270 },
        { x: 6800, y: 4170 }, { x: 6420, y: 4320 }, { x: 6020, y: 4180 },
        { x: 5600, y: 4310 }, { x: 5120, y: 4210 },
      ],
    },
  ],
  /** Reserved for manually routed paths or other surfaces in later sprints. */
  overlays: [],
};

const surfaceBiome: Record<GroundSurfaceId, GroundBiomeId> = {
  grass: 'green-region',
  'forest-meadow': 'green-region',
  'dry-grass': 'green-region',
  'rocky-soil': 'golden-sands',
  'desert-sand': 'golden-sands',
  snow: 'northern-snow',
  jungle: 'southern-jungle',
  'dark-forest': 'dark-forest',
};

function pointInPolygon(point: { x: number; y: number }, polygon: readonly { x: number; y: number }[]) {
  let inside = false;
  for (let index = 0, before = polygon.length - 1; index < polygon.length; before = index, index += 1) {
    const a = polygon[index]; const b = polygon[before];
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Matches the final painted surface, including deterministic transition masks. */
export function groundBiomeAt(point: { x: number; y: number }): GroundBiomeId | null {
  const region = [...groundMapConfig.regions].reverse().find(candidate => {
    if (point.x < candidate.x || point.x > candidate.x + candidate.width || point.y < candidate.y || point.y > candidate.y + candidate.height) return false;
    return !candidate.clipPoints || pointInPolygon(point, candidate.clipPoints);
  });
  return region ? surfaceBiome[region.surface] : null;
}
