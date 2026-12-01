import type Phaser from 'phaser';
import { vi } from 'vitest';
import approvedLayout from '../public/data/world-editor-layout.json';
import { worldConfig } from '../src/config';
import { readFoundationPosition, saveFoundationPosition } from '../src/game/systems/foundationReturnState';
import { validateEditorLayout } from '../src/game/systems/worldEditorModel';
import {
  assetPath, CRITICAL_TEXTURE_BYTES, nearbyTextures, PREFETCH_MARGIN, previousStartupTextures, startupTextures, textureBytes, worldViewAt,
} from '../src/game/systems/worldAssetPlan';
import { WorldTextureLoader } from '../src/game/systems/WorldTextureLoader';

vi.mock('phaser', () => ({
  default: { Loader: { Events: { COMPLETE: 'complete', FILE_LOAD_ERROR: 'loaderror' } } },
}));

const layout = validateEditorLayout(approvedLayout)!;
const cameraAt = (x: number, y: number) => worldViewAt({ x, y }, 1920, 1080);

describe('Hotfix 031.2 critical assets', () => {
  it('keeps the central startup budget and never blocks on distant biomes', () => {
    const before = previousStartupTextures(layout).map(asset => assetPath(asset.url));
    expect(before).toContain('assets/objects/editor/snow/kailash.png');
    expect(before).toContain('assets/objects/editor/desert/desert-cactus-monument.png');
    const view = cameraAt(worldConfig.spawn.x, worldConfig.spawn.y);
    const assets = startupTextures(layout, view, true);
    const paths = assets.map(asset => assetPath(asset.url));
    expect(paths).toContain('assets/ground/grass-meadow-v2.webp');
    expect(paths).toContain('assets/player/run-left-strip.png');
    expect(paths.some(path => /biomes\/|editor\/(desert|snow|jungle|dark-forest)|road-(snow|jungle|dark-forest)/.test(path))).toBe(false);
    expect(assets.reduce((sum, asset) => sum + textureBytes(asset), 0)).toBeLessThanOrEqual(CRITICAL_TEXTURE_BYTES);
    expect(new Set(paths).size).toBe(paths.length);
    const fox = paths.filter(path => path.includes('assets/animals/fox/'));
    expect([0, 5]).toContain(fox.length);
  });

  it.each([
    [-2000, 1000, 'desert-ground-seamless'],
    [2050, -2100, 'snow-ground'],
    [6400, 2100, 'dark-forest-ground'],
    [2000, 5000, 'jungle-ground'],
  ])('selects the local ground first when starting at %i, %i', (x, y, ground) => {
    const view = cameraAt(x, y);
    const assets = startupTextures(layout, view, true);
    expect(assets[3].key).toBe(ground);
    expect(assets.reduce((sum, asset) => sum + textureBytes(asset), 0)).toBeLessThanOrEqual(CRITICAL_TEXTURE_BYTES);
    expect(nearbyTextures(layout, view, PREFETCH_MARGIN, true)[0].key).toBe(ground);
  });

  it('keeps the return location available if the critical download needs a reload', () => {
    saveFoundationPosition({ x: 2050, y: -2100 });
    history.replaceState({}, '', '/?returnFrom=snake&lang=ru');
    expect(readFoundationPosition(false)).toEqual({ x: 2050, y: -2100 });
    expect(location.search).toContain('returnFrom=snake');
    expect(readFoundationPosition()).toEqual({ x: 2050, y: -2100 });
    expect(location.search).toBe('?lang=ru');
  });
});

function fakeScene() {
  const textures = new Set<string>();
  const requests: string[] = [];
  let pending: string[] = [];
  let loading = false;
  const listeners = new Map<string, (file?: { key: string }) => void>();
  const queue = ({ key }: { key: string }) => { pending.push(key); requests.push(key); };
  const scene = {
    textures: { exists: (key: string) => textures.has(key) },
    load: {
      image: queue, spritesheet: queue, isLoading: () => loading,
      on: (name: string, listener: () => void) => listeners.set(name, listener),
      once: (name: string, listener: () => void) => listeners.set(name, listener),
      off: (name: string) => listeners.delete(name),
      start: () => { loading = true; },
    },
  } as unknown as Phaser.Scene;
  return {
    scene, requests,
    finish(failed: string[] = []) {
      for (const key of pending) {
        if (failed.includes(key)) listeners.get('loaderror')?.({ key });
        else textures.add(key);
      }
      pending = [];
      loading = false;
      const complete = listeners.get('complete');
      listeners.delete('complete');
      complete?.();
    },
  };
}

describe('Hotfix 031.2 deferred loader', () => {
  it('reuses loaded files and prioritizes a teleport destination after the current batch', () => {
    const fake = fakeScene();
    const refresh = vi.fn();
    const loader = new WorldTextureLoader(fake.scene, refresh);
    const local = nearbyTextures(layout, cameraAt(2050, 2050), PREFETCH_MARGIN, true);
    const snow = nearbyTextures(layout, cameraAt(2050, -2100), PREFETCH_MARGIN, true);
    loader.update(local);
    loader.update(local);
    expect(fake.requests).toHaveLength(4);
    fake.finish();
    loader.update(snow);
    expect(fake.requests[4]).toEqual('snow-ground');
    expect(fake.requests).toHaveLength(8);
    expect(new Set(fake.requests).size).toBe(8);
    expect(refresh).toHaveBeenCalledOnce();
    loader.destroy();
  });

  it('stops retrying a failed deferred file after one retry', () => {
    const fake = fakeScene();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.useFakeTimers();
    try {
      const loader = new WorldTextureLoader(fake.scene, vi.fn());
      const textures = startupTextures(layout, cameraAt(2050, 2050), true).slice(0, 1);
      const key = textures[0].key;
      loader.update(textures);
      fake.finish([key]);
      loader.update(textures);
      expect(fake.requests).toEqual([key]);
      vi.advanceTimersByTime(4_100);
      loader.update(textures);
      fake.finish([key]);
      vi.advanceTimersByTime(4_100);
      loader.update(textures);
      expect(fake.requests).toEqual([key, key]);
      loader.destroy();
    } finally {
      vi.useRealTimers();
      warn.mockRestore();
    }
  });

  it('lets F2 reuse the in-flight batch and finish through the same loader', () => {
    const fake = fakeScene();
    const opened = vi.fn();
    const loader = new WorldTextureLoader(fake.scene, vi.fn());
    const nearby = nearbyTextures(layout, cameraAt(2050, 2050), PREFETCH_MARGIN, true);
    loader.update(nearby);
    loader.loadCatalog(opened);
    expect(fake.requests).toHaveLength(4);
    for (let batch = 0; batch < 30 && !opened.mock.calls.length; batch++) fake.finish();
    expect(opened).toHaveBeenCalledExactlyOnceWith(true);
    expect(new Set(fake.requests).size).toBe(fake.requests.length);
    loader.destroy();
  });
});
