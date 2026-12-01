import Phaser from 'phaser';
import { WorldFoundationScene } from './scenes/WorldFoundationScene';
import { WaterPreviewScene } from './scenes/WaterPreviewScene';
import { isWaterPreviewMode } from './previewMode';
import { loadLocalLayout } from './systems/WorldEditorController';
import { validateEditorLayout } from './systems/worldEditorModel';

export type WorldLoadState = { stage: 'preparing' | 'assets' | 'restore' | 'world' | 'ready' | 'error'; progress: number; message?: string };

export function createGame(parent: HTMLElement, approved: unknown, callbacks: { onReady?: () => void; onError?: (message?: string) => void; onState?: (state: WorldLoadState) => void } = {}) {
  const waterPreview = isWaterPreviewMode();
  const layout = waterPreview ? null : (import.meta.env.DEV ? loadLocalLayout() : null) ?? validateEditorLayout(approved);
  if (!waterPreview && !layout) throw new Error('Некорректный world-editor-layout.json');
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    backgroundColor: '#6f9b63',
    physics: { default: 'arcade', arcade: { debug: false } },
    render: { antialias: true, pixelArt: false, roundPixels: true },
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: layout ? [new WorldFoundationScene(layout)] : [WaterPreviewScene],
    loader: { maxParallelDownloads: 6, maxRetries: 0 },
    input: { activePointers: 2 },
    callbacks: {
      preBoot: current => {
        callbacks.onState?.({ stage: 'preparing', progress: 0 });
        if (callbacks.onReady) current.events.once('world-ready', callbacks.onReady);
        if (callbacks.onError) current.events.once('world-load-error', callbacks.onError);
        if (callbacks.onState) current.events.on('world-load-state', callbacks.onState);
      },
    },
  });
  return game;
}
