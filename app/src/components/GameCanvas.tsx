import { useEffect, useRef } from 'react';
import type { createGame, WorldLoadState } from '../game/createGame';
import { isWaterPreviewMode } from '../game/previewMode';

export function GameCanvas({ onReady, onError, onState }: { onReady?: () => void; onError?: (message?: string) => void; onState?: (state: WorldLoadState) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onError, onState });
  callbacks.current = { onReady, onError, onState };
  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    let game: ReturnType<typeof createGame> | undefined;
    const abort = new AbortController();
    const loadLayout = () => isWaterPreviewMode() ? Promise.resolve(undefined) : fetch(
      `${import.meta.env.BASE_URL}data/world-editor-layout.json`,
      { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30_000)]) },
    ).then(response => {
      if (!response.ok) throw new Error(`world-editor-layout.json: HTTP ${response.status}`);
      return response.json() as Promise<unknown>;
    });
    void Promise.resolve().then(async () => {
      if (abort.signal.aborted) return;
      const [engine, approved] = await Promise.all([import('../game/createGame'), loadLayout()]);
      if (abort.signal.aborted) return;
      game = engine.createGame(parent, approved, {
        onReady: () => callbacks.current.onReady?.(),
        onError: message => callbacks.current.onError?.(message),
        onState: state => callbacks.current.onState?.(state),
      });
      (window as Window & { __portfolioGame?: typeof game }).__portfolioGame = game;
    }).catch((error: unknown) => {
      if (abort.signal.aborted) return;
      callbacks.current.onError?.(error instanceof Error ? error.message : String(error));
      abort.abort();
    });
    return () => {
      abort.abort();
      if (!game) return;
      if ((window as Window & { __portfolioGame?: typeof game }).__portfolioGame === game) delete (window as Window & { __portfolioGame?: typeof game }).__portfolioGame;
      game.destroy(true);
    };
  }, []);
  return <div className="game-canvas" ref={host} aria-label="Пустой игровой мир" />;
}
