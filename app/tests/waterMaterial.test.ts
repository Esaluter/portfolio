import { describe, expect, it } from 'vitest';
import { riverWaterConfig } from '../src/config';
import { isWaterPreviewMode } from '../src/game/previewMode';
import { waterLayerOffset } from '../src/game/systems/waterMaterial';

describe('living water material', () => {
  it('keeps base, flow and highlight layers configurable and reusable', () => {
    expect(riverWaterConfig.layers.map(layer => layer.id)).toEqual(['base', 'flow', 'highlights']);
    expect(new Set(riverWaterConfig.layers.map(layer => layer.texture)).size).toBe(3);
    expect(riverWaterConfig.layers.every(layer => layer.speed > 0 && layer.alpha > 0 && layer.alpha <= 1)).toBe(true);
  });

  it('calculates deterministic wrapped offsets without a discontinuity at the tile period', () => {
    const layer = { ...riverWaterConfig.layers[1], direction: { x: 1, y: 0 } };
    const periodMs = riverWaterConfig.tileSize / layer.speed * 1000;
    expect(waterLayerOffset(layer, 0, riverWaterConfig.tileSize)).toEqual({ x: 0, y: 0 });
    expect(waterLayerOffset(layer, periodMs, riverWaterConfig.tileSize).x).toBeCloseTo(0, 8);
    expect(waterLayerOffset(layer, periodMs - 1, riverWaterConfig.tileSize).x).toBeGreaterThan(1023);
  });

  it('moves faster detail layers independently in the configured direction', () => {
    const [base, flow, highlights] = riverWaterConfig.layers;
    const baseOffset = waterLayerOffset(base, 1000, riverWaterConfig.tileSize);
    const flowOffset = waterLayerOffset(flow, 1000, riverWaterConfig.tileSize);
    const highlightOffset = waterLayerOffset(highlights, 1000, riverWaterConfig.tileSize);
    expect(flowOffset.x).toBeGreaterThan(baseOffset.x);
    expect(highlightOffset.x).toBeGreaterThan(flowOffset.x);
    expect(flowOffset.y).toBeGreaterThan(0);
  });

  it('opens only through the explicit water preview query', () => {
    expect(isWaterPreviewMode('?preview=water')).toBe(true);
    expect(isWaterPreviewMode('?preview=forest')).toBe(false);
    expect(isWaterPreviewMode('')).toBe(false);
  });
});
