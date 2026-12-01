import type { PanelId, Point } from '../config';
import type { EditorUiState } from './systems/worldEditorModel';

export type GameEventMap = {
  'ui:panel': { panel: PanelId };
  'ui:prompt': { labelKey: string | null };
  'ui:place': { titleKey: string };
  'ui:toast': { messageKey: string };
  'game:lock': { locked: boolean };
  'ui:position': { sceneId: string; x: number; y: number; width: number; height: number; view: { x: number; y: number; width: number; height: number } };
  'game:return': { fromExternal: boolean };
  'ui:editor-state': EditorUiState;
  'ui:editor-loading': boolean;
  'game:teleport': Point;
};

const bus = new EventTarget();

export function emitGameEvent<K extends keyof GameEventMap>(name: K, detail: GameEventMap[K]) {
  bus.dispatchEvent(new CustomEvent(name, { detail }));
}

export function onGameEvent<K extends keyof GameEventMap>(name: K, callback: (detail: GameEventMap[K]) => void) {
  const handler = (event: Event) => callback((event as CustomEvent<GameEventMap[K]>).detail);
  bus.addEventListener(name, handler);
  return () => bus.removeEventListener(name, handler);
}
