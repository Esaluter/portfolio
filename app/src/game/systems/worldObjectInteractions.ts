import Phaser from 'phaser';
import type { Point, WorldInteractionConfig } from '../../config';
import { emitGameEvent } from '../events';
import { nearestWorldInteraction } from './worldInteractionGeometry';

export class WorldObjectInteractions {
  private interactKey: Phaser.Input.Keyboard.Key;
  private active: WorldInteractionConfig | null = null;

  constructor(private scene: Phaser.Scene, private interactions: readonly WorldInteractionConfig[]) {
    this.interactKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
  }

  setInteractions(interactions: readonly WorldInteractionConfig[]) {
    this.interactions = interactions;
    if (this.active && !interactions.some(interaction => interaction.id === this.active?.id)) {
      this.active = null;
      emitGameEvent('ui:prompt', { labelKey: null });
    }
  }

  update(point: Point, locked: boolean) {
    const next = locked ? null : nearestWorldInteraction(point, this.interactions);
    if (next?.id !== this.active?.id) {
      this.active = next;
      emitGameEvent('ui:prompt', { labelKey: next?.labelKey ?? null });
    }
    if (!locked && this.active && Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      emitGameEvent('ui:panel', { panel: this.active.panel });
    }
    return this.active;
  }

  destroy() {
    this.active = null;
    emitGameEvent('ui:prompt', { labelKey: null });
  }
}
