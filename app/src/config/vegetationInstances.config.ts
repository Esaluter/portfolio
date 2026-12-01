import type { VegetationTypeId } from './vegetationTypes.config';

export type VegetationInstanceConfig = {
  id: string;
  type: VegetationTypeId;
  x: number;
  y: number;
  scale?: number;
  animation?: { enabled?: boolean; speed?: number; phase?: number };
};

export const vegetationInstancesConfig: readonly VegetationInstanceConfig[] = [
  { id: 'test-deciduous', type: 'deciduous', x: 1730, y: 1760 },
  { id: 'test-spruce', type: 'spruce', x: 2420, y: 1740 },
  { id: 'test-birch', type: 'birch', x: 1690, y: 2100 },
  { id: 'test-poplar', type: 'poplar', x: 2410, y: 2350 },
  { id: 'test-shrub', type: 'shrub', x: 1690, y: 2440 },
];

/** Sprint 011 meadow planting is explicit and deterministic; the original 30 forest plants remain untouched. */
export const meadowVegetationInstancesConfig: readonly VegetationInstanceConfig[] = [
  { id: 'meadow-flowering-1', type: 'flowering-tree', x: 3830, y: 900, scale: 0.92 },
  { id: 'meadow-flowering-2', type: 'flowering-tree', x: 4860, y: 900, scale: 0.84 },
  { id: 'meadow-flowering-3', type: 'flowering-tree', x: 4100, y: 2300, scale: 0.88 },
  { id: 'meadow-flowering-4', type: 'flowering-tree', x: 4800, y: 2260, scale: 0.8 },
  { id: 'meadow-berry-1', type: 'berry-shrub', x: 3740, y: 1110 },
  { id: 'meadow-berry-2', type: 'berry-shrub', x: 4910, y: 1300, scale: 0.94 },
  { id: 'meadow-berry-3', type: 'berry-shrub', x: 3980, y: 2100, scale: 1.08 },
  { id: 'meadow-berry-4', type: 'berry-shrub', x: 4900, y: 1990 },
];
