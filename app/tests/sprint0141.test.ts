import { describe, expect, it } from 'vitest';
import { bridgeConfig, playerConfig, projectsConfig, vegetationTypesConfig, worldEditorCatalog, worldLocationsConfig } from '../src/config';
import { vegetationPlayback } from '../src/game/systems/vegetationAnimation';
import controllerSource from '../src/game/systems/WorldEditorController.ts?raw';
import vegetationRendererSource from '../src/game/systems/VegetationRenderer.ts?raw';

describe('Sprint 014.1 editor and world regression hotfix', () => {
  it('routes editor trees through the shared animated vegetation renderer and playback config', () => {
    const animatedTrees = worldEditorCatalog.filter(asset => asset.source.kind === 'vegetation' && asset.id.startsWith('tree-') && vegetationTypesConfig[asset.source.type].animation.enabled);
    expect(animatedTrees).toHaveLength(4);
    for (const asset of animatedTrees) {
      expect(asset.source.kind).toBe('vegetation');
      if (asset.source.kind !== 'vegetation') continue;
      const type = vegetationTypesConfig[asset.source.type];
      expect(vegetationPlayback({ id: 'object-001', type: type.id, x: 100, y: 100 }, type).enabled).toBe(true);
    }
    expect(controllerSource).toContain('createVegetationRenderable');
    expect(controllerSource.indexOf('this.updateCulling();')).toBeLessThan(controllerSource.indexOf('if (!this.active) return;'));
    expect(vegetationRendererSource).toContain('object.anims.pause()');
  });

  it('keeps non-vegetation editor objects static and removes temporary editor graphics on exit', () => {
    for (const asset of worldEditorCatalog.filter(asset => asset.category === 'decorations')) {
      expect(asset.source.kind).not.toBe('vegetation');
    }
    expect(controllerSource).toContain('this.destroyPreview();');
    expect(controllerSource).toContain('this.destroySelection();');
    expect(controllerSource).toContain('this.selection?.destroy()');
  });

  it('masks the narrow upper front rail across the raccoon foot line without masking the whole deck', () => {
    const upperRail = bridgeConfig.visual.nearRailMaskPolygons[1];
    const top = bridgeConfig.y - bridgeConfig.visual.sourceHeight * bridgeConfig.scale / 2;
    const centerRailPoints = upperRail.filter(point => point.x === 887);
    const railTop = top + Math.min(...centerRailPoints.map(point => point.y)) * bridgeConfig.scale;
    const railBottom = top + Math.max(...centerRailPoints.map(point => point.y)) * bridgeConfig.scale;
    const playerBottom = bridgeConfig.y + playerConfig.frame.height * (1 - 0.86) * playerConfig.scale;
    expect(railTop).toBeLessThan(playerBottom);
    expect(railBottom).toBeGreaterThan(playerBottom);
    expect(Math.max(...upperRail.map(point => point.y)) - Math.min(...upperRail.map(point => point.y))).toBeLessThan(90);
  });

  it('derives cinema and game triggers from their own buildings and keeps trigger regions separate', () => {
    const locations = Object.fromEntries(worldLocationsConfig.map(location => [location.id, location]));
    for (const id of ['cinema', 'games'] as const) {
      const location = locations[id];
      expect(location.interaction.x).toBe(location.x + location.interactionOffset.x);
      expect(location.interaction.y).toBe(location.y + location.interactionOffset.y);
      expect(Math.hypot(location.interaction.x - location.x, location.interaction.y - location.y)).toBeLessThan(140);
    }
    for (const [first, second] of [['games', 'analytics'], ['cinema', 'analytics'], ['games', 'cinema']] as const) {
      const a = locations[first].interaction;
      const b = locations[second].interaction;
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.radius + b.radius);
    }
  });

  it('preserves the cinema and all game destinations', () => {
    expect(projectsConfig.cinema.href).toBe('/portfolio/cinema/index.html');
    for (const id of ['snake', 'uselessBox', 'hunters', 'moneyButton'] as const) expect(projectsConfig[id].href).toBeTruthy();
  });
});
