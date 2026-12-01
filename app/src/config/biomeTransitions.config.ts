import type { GroundBiomeId } from './groundMap.config';
import type { GroundTextureKey } from './surfaceTypes.config';

export type BiomeTransitionMaterialId = 'grass' | 'desert' | 'snow' | 'jungle' | 'dark-forest';

export const biomeTransitionMaterials: Record<BiomeTransitionMaterialId, {
  biome: GroundBiomeId; texture: GroundTextureKey; worldScale: number; name: { ru: string; en: string };
}> = {
  grass: { biome: 'green-region', texture: 'grass-meadow-v2', worldScale: 512 / 627, name: { ru: 'Трава', en: 'Grass' } },
  desert: { biome: 'golden-sands', texture: 'desert-ground-seamless', worldScale: 1, name: { ru: 'Пустыня', en: 'Desert' } },
  snow: { biome: 'northern-snow', texture: 'snow-ground', worldScale: 1.25, name: { ru: 'Снег', en: 'Snow' } },
  jungle: { biome: 'southern-jungle', texture: 'jungle-ground', worldScale: 1, name: { ru: 'Джунгли', en: 'Jungle' } },
  'dark-forest': { biome: 'dark-forest', texture: 'dark-forest-ground', worldScale: 1, name: { ru: 'Дремучий лес', en: 'Dark Forest' } },
};

export const biomeTransitionPairs = [
  { id: 'grass-dark-forest', materials: ['grass', 'dark-forest'] },
  { id: 'grass-desert', materials: ['grass', 'desert'] },
  { id: 'grass-snow', materials: ['grass', 'snow'] },
  { id: 'grass-jungle', materials: ['grass', 'jungle'] },
  { id: 'dark-forest-snow', materials: ['dark-forest', 'snow'] },
  { id: 'dark-forest-jungle', materials: ['dark-forest', 'jungle'] },
  { id: 'desert-jungle', materials: ['desert', 'jungle'] },
  // The northern desert strip directly touches snow in the actual ground map.
  { id: 'desert-snow', materials: ['desert', 'snow'] },
] as const satisfies readonly { id: string; materials: readonly [BiomeTransitionMaterialId, BiomeTransitionMaterialId] }[];

export type BiomeTransitionPairId = (typeof biomeTransitionPairs)[number]['id'];

export function biomeTransitionPair(id: BiomeTransitionPairId) {
  return biomeTransitionPairs.find(pair => pair.id === id)!;
}

export function oppositeTransitionMaterial(id: BiomeTransitionPairId, baseBiome: GroundBiomeId): BiomeTransitionMaterialId | null {
  const [first, second] = biomeTransitionPair(id).materials;
  if (biomeTransitionMaterials[first].biome === baseBiome) return second;
  if (biomeTransitionMaterials[second].biome === baseBiome) return first;
  return null;
}
