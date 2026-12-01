import { useEffect, useState } from 'react';
import { performanceCheckpoint, readPerformanceDiagnosticFlags } from '../game/systems/performanceDiagnostics';
import type { WorldMapPosition } from './WorldMap';

type ChromiumPerformance = Performance & {
  memory?: { usedJSHeapSize: number };
};

const WARMUP_MS = 1_000;
const WINDOW_MS = 1_000;

export function PerformanceProbe({ position = null, editor = false }: { position?: WorldMapPosition | null; editor?: boolean }) {
  const flags = readPerformanceDiagnosticFlags();
  const checkpoint = performanceCheckpoint(position, editor);
  const [report, setReport] = useState('warming up');

  useEffect(() => {
    if (!flags.enabled) return;
    let frame = 0;
    let previous = performance.now();
    let started = previous;
    let samples: number[] = [];
    let animationFrame = 0;

    const measure = (now: number) => {
      const delta = now - previous;
      previous = now;
      if (now - started >= WARMUP_MS) samples.push(delta);
      if (now - started >= WARMUP_MS + WINDOW_MS) {
        const sorted = [...samples].sort((a, b) => a - b);
        const total = samples.reduce((sum, value) => sum + value, 0);
        const average = total / samples.length;
        const p95 = sorted[Math.floor((sorted.length - 1) * 0.95)];
        const maximum = sorted.at(-1) ?? 0;
        const longFrames = samples.filter(value => value > 25).length;
        const heap = (performance as ChromiumPerformance).memory?.usedJSHeapSize;
        const game = (window as Window & { __portfolioGame?: { scene: { getScenes: (active: boolean) => Array<{ children: { list: unknown[] } }> }; textures: { getTextureKeys: () => string[] }; loop?: { actualFps?: number } } }).__portfolioGame;
        const activeObjects = game?.scene.getScenes(true).reduce((sum, scene) => sum + scene.children.list.length, 0);
        const textures = game?.textures.getTextureKeys().length;
        const currentFps = game?.loop?.actualFps ?? 1000 / (samples.at(-1) ?? average);
        setReport([
          `fps ${currentFps.toFixed(1)}`,
          `avg ${(1000 / average).toFixed(1)}`,
          `frame ${(samples.at(-1) ?? average).toFixed(2)} ms`,
          `p95 ${p95.toFixed(2)} ms`,
          `max ${maximum.toFixed(2)} ms`,
          `long ${longFrames}/${samples.length}`,
          `objects ${activeObjects ?? 'n/a'}`,
          `textures ${textures ?? 'n/a'}`,
          `heap ${heap ? `${(heap / 1_048_576).toFixed(1)} MB` : 'n/a'}`,
          `at ${checkpoint}`,
          `tick ${frame}`,
        ].join(' | '));
        samples = [];
        started = now - WARMUP_MS;
      }
      frame += 1;
      animationFrame = requestAnimationFrame(measure);
    };
    animationFrame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(animationFrame);
  }, [checkpoint, flags.enabled]);

  if (!flags.enabled) return null;
  return <output aria-label="Performance diagnostics" style={{
    position: 'absolute', right: 12, top: 12, zIndex: 20, padding: '8px 10px',
    color: '#fff', background: '#06120ee6', font: '12px monospace', pointerEvents: 'none',
  }}>{report}</output>;
}
