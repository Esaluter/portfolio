import { describe, expect, it } from 'vitest';
import {
  assetsConfig,
  vegetationAnimationConfig,
  vegetationInstancesConfig,
  vegetationTypesConfig,
} from '../src/config';
import { vegetationPlayback } from '../src/game/systems/vegetationAnimation';
import { vegetationCollision } from '../src/game/systems/vegetationGeometry';

describe('Sprint 005 living vegetation', () => {
  it('defines one five-frame PNG strip for every vegetation type', () => {
    for (const type of Object.values(vegetationTypesConfig).filter(type => type.animation.enabled)) {
      expect(type.animation.enabled).toBe(true);
      expect(type.animation.frameCount).toBe(5);
      expect(type.animation.frameWidth).toBeGreaterThan(0);
      expect(type.animation.frameHeight).toBeGreaterThan(0);
      expect(assetsConfig.vegetationAnimations[type.animation.sheet]).toMatch(/assets\/vegetation\/animated\/.+-wind-strip\.png$/);
    }
  });

  it('keeps original static PNG assets available as fallbacks', () => {
    for (const type of Object.values(vegetationTypesConfig)) {
      expect(assetsConfig.vegetation[type.texture]).toMatch(/assets\/vegetation\/.+\.png$/);
    }
  });

  it('uses a smooth ping-pong cycle with center and both wind extremes', () => {
    expect(vegetationAnimationConfig.cycle).toEqual([0, 1, 2, 1, 0, 3, 4, 3]);
    expect(new Set(vegetationAnimationConfig.cycle)).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  it('derives stable but asynchronous playback from the fixed seed', () => {
    const playbacks = vegetationInstancesConfig.map(instance =>
      vegetationPlayback(instance, vegetationTypesConfig[instance.type]));
    expect(vegetationPlayback(vegetationInstancesConfig[0], vegetationTypesConfig.deciduous)).toEqual(playbacks[0]);
    expect(new Set(playbacks.map(playback => playback.startFrame)).size).toBeGreaterThan(1);
    expect(new Set(playbacks.map(playback => playback.timeScale.toFixed(4))).size).toBe(5);
    expect(playbacks.every(playback => playback.enabled)).toBe(true);
  });

  it('honors per-instance phase, speed, and disable overrides', () => {
    const source = vegetationInstancesConfig[0];
    const playback = vegetationPlayback({ ...source, animation: { phase: 11, speed: 0.75 } }, vegetationTypesConfig.deciduous);
    expect(playback.startFrame).toBe(3);
    expect(playback.timeScale).toBe(0.75);
    expect(vegetationPlayback({ ...source, animation: { enabled: false } }, vegetationTypesConfig.deciduous).enabled).toBe(false);
  });

  it('does not couple animation settings to collision geometry', () => {
    const source = vegetationInstancesConfig[0];
    expect(vegetationCollision({ ...source, animation: { enabled: false, phase: 4, speed: 2 } })).toEqual(vegetationCollision(source));
  });
});
