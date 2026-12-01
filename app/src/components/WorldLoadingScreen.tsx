import { useState } from 'react';
import type { WorldLoadState } from '../game/createGame';

const labels: Record<WorldLoadState['stage'], string> = {
  preparing: 'Подготавливаем запуск…', assets: 'Загружаем основу мира…', restore: 'Восстанавливаем раскладку…',
  world: 'Создаём мир…', ready: 'Мир готов', error: 'Не удалось загрузить мир',
};

export function WorldLoadingScreen({ state, onRetry }: { state: WorldLoadState; onRetry: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  const ready = state.stage === 'ready'; const failed = state.stage === 'error';
  return <div className={`world-loading ${ready ? 'ready' : ''}`} onTransitionEnd={() => { if (ready) setDismissed(true); }} role={failed ? 'alert' : 'status'} aria-live="polite">
    <div className="world-loading-mark" aria-hidden="true">🦝⛏️</div>
    <strong>ЕНОТКОРП</strong>
    <span>{state.message || labels[state.stage]}</span>
    {failed ? <button onClick={onRetry}>Повторить загрузку</button> : <i aria-hidden="true"><b style={{ width: `${Math.round(state.progress * 100)}%` }} /></i>}
  </div>;
}
