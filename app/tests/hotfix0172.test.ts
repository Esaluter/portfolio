import { describe, expect, it } from 'vitest';
import groundRendererSource from '../src/game/systems/GroundRenderer.ts?raw';

describe('Hotfix 017.2 performance recovery', () => {
  it('applies each static ground clip once to its region container', () => {
    expect(groundRendererSource).toContain('this.scene.add.container(0, 0).setMask(clip)');
    expect(groundRendererSource).toContain('regionTarget.add(image)');
    expect(groundRendererSource).toContain('regionTarget.add(overlay)');
    expect(groundRendererSource).not.toContain('image.setMask(clip)');
    expect(groundRendererSource).not.toContain('overlay.setMask(clip)');
  });

  it('keeps detail graphics inside the same clipped region instead of adding another mask pass', () => {
    expect(groundRendererSource).toContain('this.createDetails(region, regionTarget)');
    expect(groundRendererSource).toContain('target.add(details)');
    expect(groundRendererSource).not.toContain('graphics().setMask(mask)');
  });
});
