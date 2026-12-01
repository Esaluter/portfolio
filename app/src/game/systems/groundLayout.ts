import type { GroundRegionConfig, GroundSurfaceConfig, GroundTextureKey } from '../../config';

export type GroundTilePlacement = {
  column: number;
  row: number;
  x: number;
  y: number;
  size: number;
  texture: GroundTextureKey;
  cropX: number;
  cropY: number;
  cropSize: number;
  flipX: boolean;
  flipY: boolean;
};

function coordinateRandom(seed: number, column: number, row: number) {
  let value = seed ^ Math.imul(column + 1, 0x45d9f3b) ^ Math.imul(row + 1, 0x119de1f3);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4_294_967_296;
}

function selectVariant(surface: GroundSurfaceConfig, random: number): GroundTextureKey {
  const total = surface.variants.reduce((sum, variant) => sum + variant.weight, 0);
  let cursor = random * total;
  for (const variant of surface.variants) {
    cursor -= variant.weight;
    if (cursor < 0) return variant.texture;
  }
  return surface.variants.at(-1)!.texture;
}

const wrappedIndex = (value: number, modulus: number) => ((value % modulus) + modulus) % modulus;

export function createGroundLayout(region: GroundRegionConfig, surface: GroundSurfaceConfig): GroundTilePlacement[] {
  const columns = Math.ceil(region.width / surface.tileSize);
  const rows = Math.ceil(region.height / surface.tileSize);
  const tiles: GroundTilePlacement[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = region.x + column * surface.tileSize;
      const y = region.y + row * surface.tileSize;
      const randomColumn = (x - (region.randomOrigin?.x ?? region.x)) / surface.tileSize;
      const randomRow = (y - (region.randomOrigin?.y ?? region.y)) / surface.tileSize;
      const transformRandom = coordinateRandom(region.seed ^ 0x51633e2d, randomColumn, randomRow);
      tiles.push({
        column,
        row,
        x,
        y,
        size: surface.tileSize,
        texture: selectVariant(surface, coordinateRandom(region.seed, randomColumn, randomRow)),
        cropX: wrappedIndex(randomColumn, surface.atlasColumns) * surface.sourceTileSize,
        cropY: wrappedIndex(randomRow, surface.atlasColumns) * surface.sourceTileSize,
        cropSize: surface.sourceTileSize,
        flipX: Boolean(surface.randomFlip && transformRandom > 0.5),
        flipY: Boolean(surface.randomFlip && (transformRandom * 7 % 1) > 0.5),
      });
    }
  }
  return tiles;
}
