import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NASA_OBSERVATORY_URL, quickNavigationForLayout, worldEditorAsset } from '../src/config';
import { Panel } from '../src/components/Panel';
import type { EditorLayout } from '../src/game/systems/worldEditorModel';
import panelSource from '../src/components/Panel.tsx?raw';

const object = (id: string, assetId: string, x: number, y: number, scale = 1) => ({
  id, assetId, x, y, scale, rotation: 0,
});

describe('Sprint 030 NASA Observatory', () => {
  it('renders the complete bilingual Observatory experience and one safe external link', () => {
    const ru = renderToStaticMarkup(<Panel panel="observatory" lang="ru" onClose={() => undefined} />);
    const en = renderToStaticMarkup(<Panel panel="observatory" lang="en" onClose={() => undefined} />);

    expect(ru).toContain('ЕНОТКОРП · ОКНО ВО ВСЕЛЕННУ');
    expect(ru).toContain('Настоящий космос ждёт тебя.');
    expect(ru).toContain('🚀 Открыть окно во Вселенную');
    expect(ru).toContain('Путешествие продолжится в NASA Observatory');
    expect(en).toContain('RACCOONCORP · WINDOW TO THE UNIVERSE');
    expect(en).toContain('The real universe awaits.');
    expect(en).toContain('🚀 Open the Window to the Universe');
    expect(en).toContain('Your journey continues in NASA Observatory');
    expect(ru).toContain(`href="${NASA_OBSERVATORY_URL}"`);
    expect(ru).toContain('target="_blank"');
    expect(ru).toContain('rel="noopener noreferrer"');
    expect(panelSource).not.toContain('<iframe');
    expect(panelSource.match(/NASA_OBSERVATORY_URL/g)).toHaveLength(2);
  });

  it('keeps all three Observatory objects connected to the shared panel', () => {
    const ids = ['building-observatory-1', 'building-observatory-2', 'building-observatory-3'];
    expect(ids.map(id => worldEditorAsset(id)?.interaction?.panel)).toEqual(['observatory', 'observatory', 'observatory']);
  });

  it('adds one travel destination for a placed Observatory at its interaction point', () => {
    const layout: EditorLayout = {
      version: 1,
      objects: [
        object('observatory-3', 'building-observatory-3', 900, 700, 0.8),
        object('observatory-1', 'building-observatory-1', 400, 300, 1.25),
        object('observatory-2', 'building-observatory-2', 600, 500),
      ],
    };
    const destination = quickNavigationForLayout(layout).find(item => item.id === 'observatory');
    const interaction = worldEditorAsset('building-observatory-1')!.interaction!;

    expect(destination).toEqual({
      id: 'observatory',
      labelKey: 'quick.observatory',
      icon: '🔭',
      point: {
        x: 400 + interaction.offsetX * 1.25,
        y: 300 + interaction.offsetY * 1.25,
      },
    });
  });

  it('uses another placed variant when the primary one is absent and creates no false destination', () => {
    const variantTwo: EditorLayout = {
      version: 1,
      objects: [object('observatory-2', 'building-observatory-2', 700, 800)],
    };
    expect(quickNavigationForLayout(variantTwo).find(item => item.id === 'observatory')).toBeDefined();
    const emptyLayout: EditorLayout = { version: 1, objects: [] };
    expect(quickNavigationForLayout(emptyLayout).some(item => item.id === 'observatory')).toBe(false);
  });
});
