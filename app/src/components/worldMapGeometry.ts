import type { Point } from '../config';

export const pointsToSvg = (points: readonly Point[]) => points.map(point => `${point.x},${point.y}`).join(' ');

export const worldPercent = (value: number, extent: number, origin = 0) => `${Math.max(0, Math.min(100, (value - origin) / extent * 100))}%`;

export type CameraView = { x: number; y: number; width: number; height: number };

export function clampCameraView(view: CameraView, world: { x?: number; y?: number; width: number; height: number }): CameraView {
  const minX = world.x ?? 0;
  const minY = world.y ?? 0;
  return {
    x: Math.max(minX, Math.min(minX + world.width, view.x)),
    y: Math.max(minY, Math.min(minY + world.height, view.y)),
    width: Math.max(0, Math.min(world.width, view.width)),
    height: Math.max(0, Math.min(world.height, view.height)),
  };
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
  const editable = target.closest('input, textarea, select, [contenteditable], [role="textbox"]');
  return Boolean(editable && editable.getAttribute('contenteditable') !== 'false');
}

export function worldMapKeyAction(code: string, key: string, repeat = false, editable = false): 'toggle' | 'close' | null {
  if (code === 'Escape' || key === 'Escape') return 'close';
  if (editable) return null;
  if (code === 'KeyM' && !repeat) return 'toggle';
  return null;
}
