import type { LegacyVegetationTypeId } from './vegetationTypes.config';

export type ForestZoneConfig = {
  id: string;
  column: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isCentral: boolean;
};

export const forestExpansionConfig = {
  bounds: { x: 512, y: 512, width: 3072, height: 3072 },
  zoneSize: 1024,
  columns: 3,
  rows: 3,
  centralZoneId: 'forest-center',
} as const;

export const forestZonesConfig: readonly ForestZoneConfig[] = Array.from(
  { length: forestExpansionConfig.columns * forestExpansionConfig.rows },
  (_, index) => {
    const column = index % forestExpansionConfig.columns;
    const row = Math.floor(index / forestExpansionConfig.columns);
    const isCentral = column === 1 && row === 1;
    return {
      id: isCentral ? forestExpansionConfig.centralZoneId : `forest-${row}-${column}`,
      column,
      row,
      x: forestExpansionConfig.bounds.x + column * forestExpansionConfig.zoneSize,
      y: forestExpansionConfig.bounds.y + row * forestExpansionConfig.zoneSize,
      width: forestExpansionConfig.zoneSize,
      height: forestExpansionConfig.zoneSize,
      isCentral,
    };
  },
);

export const forestVegetationGenerationConfig = {
  seed: 60_620_026,
  counts: {
    deciduous: 5,
    spruce: 5,
    birch: 5,
    poplar: 5,
    shrub: 5,
  } satisfies Record<LegacyVegetationTypeId, number>,
  excludedZoneIds: [forestExpansionConfig.centralZoneId] as readonly string[],
  pathClearance: 78,
  spawnClearance: 190,
  collisionPadding: 22,
  minimumBaseDistance: 118,
  workshopClearance: 520,
  lakeClearance: 90,
  riverClearance: 55,
  outerMargin: { x: 180, top: 350, bottom: 64 },
  zoneInset: 56,
  maxAttemptsPerInstance: 600,
} as const;
