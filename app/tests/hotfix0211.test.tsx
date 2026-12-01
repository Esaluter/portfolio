import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { assetsConfig, groundMapConfig, surfaceTypesConfig, worldConfig } from '../src/config';
import { WorldMap } from '../src/components/WorldMap';
import { parseEditorLayout, serializeEditorLayout, type EditorLayout } from '../src/game/systems/worldEditorModel';
import rendererSource from '../src/game/systems/GroundRenderer.ts?raw';

describe('Hotfix 021.1 Endless North', () => {
  it('doubles only the northern snow extent while preserving the established world edges and spawn', () => {
    expect(worldConfig).toMatchObject({
      x: -3072, y: -4096, width: 10240, height: 10240,
      maxX: 7168, maxY: 6144, spawn: { x: 2050, y: 2050 },
    });
    expect(groundMapConfig.regions.find(region => region.id === 'northern-snow-ground'))
      .toMatchObject({ x: -3072, y: -4096, width: 10240, height: 4096, surface: 'snow' });
  });

  it('uses one scaled static TileSprite and the dedicated seamless texture derivative', () => {
    expect(assetsConfig.ground['snow-ground']).toMatch(/snow_ground_seamless\.png$/);
    expect(surfaceTypesConfig.snow).toMatchObject({ renderMode: 'tile-sprite', tileScale: 1.25 });
    expect(rendererSource).toContain('.setTileScale(surface.tileScale ?? 1)');
    expect(rendererSource.match(/add\.tileSprite/g)).toHaveLength(1);
  });

  it('keeps both maps square after later world expansion', () => {
    const markup = renderToStaticMarkup(<WorldMap
      lang="ru"
      position={{ x: 2050, y: -3500, view: { x: 1400, y: -3900, width: 1280, height: 720 } }}
      largeOpen={false}
      onOpenLarge={() => undefined}
      onCloseLarge={() => undefined}
      onOpenPanel={() => undefined}
    />);
    expect(markup).toContain('viewBox="-3072 -4096 10240 10240"');
    expect(markup).toContain('aspect-ratio:10240/10240');
    expect(markup).toContain('world-map-snow');
  });

  it('keeps JSON v1 round-trips valid in the remote north', () => {
    const layout: EditorLayout = {
      version: 1,
      objects: [{ id: 'remote-north', assetId: 'desert-rock-medium', x: -2500, y: -3900, scale: 1, rotation: 0 }],
      roads: [],
      waters: [],
    };
    expect(parseEditorLayout(serializeEditorLayout(layout))).toEqual(layout);
  });
});
