import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorldMap } from '../src/components/WorldMap';
import { animalTypesConfig } from '../src/config';
import { visualBoundsVisible } from '../src/game/systems/worldEditorGeometry';

const position = { x: 0, y: 0, view: { x: 0, y: 0, width: 1000, height: 800 } };
const mapProps = {
  lang: 'ru' as const, position, largeOpen: true,
  onOpenLarge: () => undefined, onCloseLarge: () => undefined, onOpenPanel: () => undefined,
};

describe('Visibility, observatory map and fox animation hotfix', () => {
  it('keeps a large visual visible while any part of its bounds intersects the expanded camera view', () => {
    const view = { x: 0, y: 0, width: 1000, height: 800 };
    expect(visualBoundsVisible({ x: -500, y: 100, width: 600, height: 300 }, view, 0)).toBe(true);
    expect(visualBoundsVisible({ x: 1000, y: 300, width: 400, height: 200 }, view, 0)).toBe(true);
    expect(visualBoundsVisible({ x: -601, y: 100, width: 600, height: 300 }, view, 0)).toBe(false);
    expect(visualBoundsVisible({ x: 1001, y: 300, width: 400, height: 200 }, view, 0)).toBe(false);
  });

  it('maps every placed observatory variant at its live coordinates and ignores unrelated objects', () => {
    const layout = { objects: [
      { id: 'obs-1', assetId: 'building-observatory-1', x: -2000, y: -1000 },
      { id: 'obs-2', assetId: 'building-observatory-2', x: 1000, y: 2000 },
      { id: 'obs-3', assetId: 'building-observatory-3', x: 6000, y: 5000 },
      { id: 'fox', assetId: 'animal-fox', x: 3000, y: 3000 },
      { id: 'kailash', assetId: 'snow-kailash', x: 4000, y: 4000 },
    ] };
    const markup = renderToStaticMarkup(<WorldMap {...mapProps} layout={layout} />);
    expect(markup.match(/world-map-marker/g)).toHaveLength(3);
    expect(markup.match(/world-map-dot/g)).toHaveLength(6);
    expect(markup).toContain('left:10.46875%');
    expect(markup).toContain('left:39.765625%');
    expect(markup).toContain('left:88.59375%');
  });

  it('removes and moves observatory markers directly from the current layout', () => {
    const first = renderToStaticMarkup(<WorldMap {...mapProps} layout={{ objects: [{ id: 'obs', assetId: 'building-observatory-1', x: 0, y: 0 }] }} />);
    const moved = renderToStaticMarkup(<WorldMap {...mapProps} layout={{ objects: [{ id: 'obs', assetId: 'building-observatory-1', x: 1024, y: 0 }] }} />);
    const removed = renderToStaticMarkup(<WorldMap {...mapProps} layout={{ objects: [] }} />);
    expect(first).toContain('left:30%');
    expect(moved).toContain('left:40%');
    expect(removed).not.toContain('world-map-marker');
  });

  it('keeps the repaired fox run sheet aligned to eight 220 by 150 frames', () => {
    expect(animalTypesConfig.fox.frame).toEqual({ width: 220, height: 150 });
    expect(animalTypesConfig.fox.animations.run.frameCount).toBe(8);
  });
});
