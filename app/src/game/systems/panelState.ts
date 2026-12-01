import type { PanelId } from '../../config';

export type PanelStateAction =
  | { type: 'open'; panel: Exclude<PanelId, null> }
  | { type: 'close' }
  | { type: 'escape' };

export function panelStateReducer(_state: PanelId, action: PanelStateAction): PanelId {
  if (action.type === 'open') return action.panel;
  return null;
}
