import Phaser from 'phaser';
import {
  animalAnimationKey, animalSimulationConfig, animalTypesConfig, worldConfig, worldEditorAsset,
  type AnimalAnimationId, type AnimalTypeConfig, type AnimalTypeId, type CollisionRect, type Point,
} from '../../config';
import { agentSegmentIsWalkable, findPath, isAgentWalkable, nearestWalkable } from './pathfinding';
import { setAnimalDirection } from './animalDirection';
import {
  animalBehaviorFor, animalReaction, animalStateDuration, chooseNextAnimalState, clampAnimalPoint, effectiveAnimalTerritories,
  randomPointInTerritory, seededAnimalRandom, territoryContainsPoint, type AnimalRuntimeStateId,
} from './animalBehavior';
import { type EditorAnimalBehavior, type EditorLayout, type EditorObject, isAnimalObject } from './worldEditorModel';

type RuntimeAnimal = {
  object: EditorObject; sprite: Phaser.GameObjects.Sprite; behavior: EditorAnimalBehavior; type: AnimalTypeId;
  state: AnimalRuntimeStateId; remainingMs: number; route: Point[]; target?: Point;
  reactionCooldownMs: number; stuckMs: number; lastPosition: Point; random: () => number;
  groundPosition: Point; altitude: number; shadow?: Phaser.GameObjects.Ellipse;
};

const animationForState = (state: AnimalRuntimeStateId): AnimalAnimationId => {
  if (state === 'flee' || state === 'approach' || state === 'run') return 'run';
  if (state === 'perched' || state === 'takeoff' || state === 'flying' || state === 'landing') return state;
  return state;
};
const animalConfig = (type: AnimalTypeId): AnimalTypeConfig => animalTypesConfig[type];

export class AnimalBehaviorSystem {
  private animals = new Map<string, RuntimeAnimal>();
  private layout: EditorLayout = { version: 1, objects: [] };
  private obstacles: CollisionRect[] = [];

  constructor(private scene: Phaser.Scene) {}

  sync(layout: EditorLayout, visuals: ReadonlyMap<string, Phaser.GameObjects.GameObject>, obstacles: CollisionRect[], keepExisting = false) {
    if (!keepExisting) this.destroy();
    this.layout = layout; this.obstacles = obstacles;
    layout.objects.filter(isAnimalObject).forEach(object => {
      if (this.animals.has(object.id)) return;
      const visual = visuals.get(object.id); const source = worldEditorAsset(object.assetId)?.source;
      if (!(visual instanceof Phaser.GameObjects.Sprite) || source?.kind !== 'animal') return;
      const random = seededAnimalRandom(object.id); const config = animalConfig(source.type);
      const bird = config.kind === 'bird';
      const shadow = bird
        ? this.scene.add.ellipse(object.x, object.y, 58 * object.scale, 18 * object.scale, 0x17251d, 0.22).setDepth(object.y - 1).setVisible(false)
        : undefined;
      this.animals.set(object.id, {
        object, sprite: visual, type: source.type, behavior: animalBehaviorFor(layout, object),
        state: bird ? 'perched' : 'idle',
        remainingMs: bird && config.flight
          ? config.flight.minRestMs + random() * (config.flight.maxRestMs - config.flight.minRestMs)
          : 1200 + random() * 1600,
        route: [], reactionCooldownMs: 0, stuckMs: 0, lastPosition: { x: object.x, y: object.y }, random,
        groundPosition: { x: object.x, y: object.y }, altitude: 0, shadow,
      });
    });
  }

  update(delta: number, player: Point, editorActive: boolean) {
    if (editorActive) return;
    this.animals.forEach(animal => this.updateAnimal(animal, Math.min(delta, 80), player));
  }

  destroy() {
    this.animals.forEach(animal => animal.shadow?.destroy()); this.animals.clear();
  }

  runtimeState(id: string) { return this.animals.get(id)?.state; }

  private updateAnimal(animal: RuntimeAnimal, delta: number, player: Point) {
    const config = animalConfig(animal.type);
    if (config.kind === 'bird') { this.updateBird(animal, delta, player); return; }
    const distance = Phaser.Math.Distance.Between(animal.sprite.x, animal.sprite.y, player.x, player.y);
    if (distance > animalSimulationConfig.activeDistance) {
      if (animal.sprite.anims.isPlaying) animal.sprite.anims.pause();
      return;
    }
    if (animal.sprite.visible && animal.sprite.anims.isPaused) animal.sprite.anims.resume();
    if (!animal.behavior.autonomous) {
      if (animal.state !== 'idle' || animal.route.length) this.stop(animal, 'idle');
      return;
    }
    animal.reactionCooldownMs = Math.max(0, animal.reactionCooldownMs - delta);
    const reacting = animal.state === 'flee' || animal.state === 'approach';
    if (animal.reactionCooldownMs <= 0) {
      const reaction = animalReaction(animal.behavior, distance, reacting, animal.random);
      if (reaction && reaction !== animal.state) {
        this.startMovement(animal, reaction, player); animal.reactionCooldownMs = animalSimulationConfig.reactionCooldownMs;
      } else if (!reaction && reacting) {
        this.stop(animal, 'idle'); animal.reactionCooldownMs = animalSimulationConfig.reactionCooldownMs;
      }
    }
    if (animal.state === 'walk' || animal.state === 'run' || animal.state === 'flee' || animal.state === 'approach') {
      this.move(animal, delta); return;
    }
    animal.remainingMs -= delta;
    if (animal.remainingMs > 0) return;
    const next = chooseNextAnimalState(animal.behavior, animal.random);
    if (next === 'walk') this.startMovement(animal, 'walk', player);
    else this.setState(animal, next);
  }

  private updateBird(animal: RuntimeAnimal, delta: number, player: Point) {
    const config = animalConfig(animal.type); const flight = config.flight!;
    const distance = Phaser.Math.Distance.Between(animal.groundPosition.x, animal.groundPosition.y, player.x, player.y);
    if (distance > animalSimulationConfig.activeDistance) {
      if (animal.sprite.anims.isPlaying) animal.sprite.anims.pause();
      animal.shadow?.setVisible(false); return;
    }
    if (animal.sprite.anims.isPaused) animal.sprite.anims.resume();
    if (!animal.behavior.autonomous) {
      animal.altitude = 0; animal.groundPosition = { x: animal.object.x, y: animal.object.y };
      if (animal.state !== 'perched') this.setBirdState(animal, 'perched');
      this.updateBirdVisual(animal); return;
    }
    animal.remainingMs -= delta;
    if (animal.state === 'perched' || animal.state === 'idle') {
      if (animal.remainingMs <= 0) {
        if (animal.behavior.allowWalk && animal.random() < flight.chance) this.startBirdFlight(animal, player);
        else this.setBirdState(animal, animal.state === 'perched' ? 'idle' : 'perched');
      }
    } else if (animal.state === 'takeoff') {
      animal.altitude = Math.min(flight.height, animal.altitude + flight.height * delta / 900);
      if (animal.remainingMs <= 0 || animal.altitude >= flight.height) this.setBirdState(animal, 'flying');
    } else if (animal.state === 'flying') {
      const target = animal.target;
      if (!target) this.setBirdState(animal, 'landing');
      else {
        const dx = target.x - animal.groundPosition.x; const dy = target.y - animal.groundPosition.y;
        const remaining = Math.hypot(dx, dy);
        if (remaining <= 7 || animal.remainingMs <= 0) this.setBirdState(animal, 'landing');
        else {
          const travel = Math.min(remaining, animal.behavior.runSpeed * delta / 1000);
          animal.groundPosition = { x: animal.groundPosition.x + dx / remaining * travel, y: animal.groundPosition.y + dy / remaining * travel };
          setAnimalDirection(animal.sprite, dx);
        }
      }
    } else if (animal.state === 'landing') {
      animal.altitude = Math.max(0, animal.altitude - flight.height * delta / 1000);
      if (animal.remainingMs <= 0 || animal.altitude <= 0) {
        animal.altitude = 0; this.setBirdState(animal, 'perched');
      }
    }
    this.updateBirdVisual(animal);
  }

  private startBirdFlight(animal: RuntimeAnimal, player: Point) {
    const target = this.chooseTarget(animal, 'walk', player);
    if (!target) { this.setBirdState(animal, 'perched'); return; }
    this.setBirdState(animal, 'takeoff'); animal.target = target;
  }

  private setBirdState(animal: RuntimeAnimal, state: 'perched' | 'idle' | 'takeoff' | 'flying' | 'landing') {
    const flight = animalConfig(animal.type).flight!;
    animal.state = state;
    if (state === 'perched') {
      animal.remainingMs = flight.minRestMs + animal.random() * (flight.maxRestMs - flight.minRestMs); animal.target = undefined;
    } else if (state === 'idle') animal.remainingMs = 2200 + animal.random() * 3200;
    else if (state === 'takeoff') animal.remainingMs = 900;
    else if (state === 'flying') animal.remainingMs = 6500 + animal.random() * 3500;
    else animal.remainingMs = 1000;
    this.playAnimation(animal, state);
  }

  private updateBirdVisual(animal: RuntimeAnimal) {
    animal.sprite.setPosition(animal.groundPosition.x, animal.groundPosition.y - animal.altitude)
      .setDepth(animal.groundPosition.y + animal.altitude + 1);
    const shadowScale = Math.max(0.48, 1 - animal.altitude / 360);
    animal.shadow?.setPosition(animal.groundPosition.x, animal.groundPosition.y)
      .setScale(shadowScale).setDepth(animal.groundPosition.y - 1).setVisible(animal.altitude > 2);
  }

  private playAnimation(animal: RuntimeAnimal, state: AnimalRuntimeStateId) {
    const animation = animationForState(state);
    if (animalConfig(animal.type).animations[animation]) animal.sprite.play(animalAnimationKey(animal.type, animation), true);
  }

  private setState(animal: RuntimeAnimal, state: AnimalRuntimeStateId) {
    animal.state = state; animal.route = []; animal.target = undefined; animal.stuckMs = 0;
    animal.remainingMs = animalStateDuration(state, animal.behavior.activity, animal.random);
    this.playAnimation(animal, state);
  }

  private stop(animal: RuntimeAnimal, state: 'idle' | 'sit' | 'sleep') {
    this.setState(animal, state); setAnimalDirection(animal.sprite, 0);
  }

  private startMovement(animal: RuntimeAnimal, state: 'walk' | 'run' | 'flee' | 'approach', player: Point) {
    const target = this.chooseTarget(animal, state, player);
    if (!target) { this.stop(animal, 'idle'); return; }
    const start = animalConfig(animal.type).kind === 'bird' ? animal.groundPosition : { x: animal.sprite.x, y: animal.sprite.y };
    const route = agentSegmentIsWalkable(start, target, worldConfig.navigation, this.obstacles)
      ? [target] : findPath(start, target, this.obstacles, worldConfig).slice(1);
    if (!route.length) { this.stop(animal, 'idle'); return; }
    this.setState(animal, state); animal.route = route; animal.target = target;
  }

  private chooseTarget(animal: RuntimeAnimal, state: 'walk' | 'run' | 'flee' | 'approach', player: Point) {
    const current = animalConfig(animal.type).kind === 'bird' ? animal.groundPosition : { x: animal.sprite.x, y: animal.sprite.y };
    const territories = effectiveAnimalTerritories(this.layout, animal.behavior);
    const insideAllowed = (point: Point) => animal.behavior.mode === 'wanderer' || !territories.length || territories.some(territory => territoryContainsPoint(territory, point));
    const candidates: Point[] = [];
    if (state === 'approach') {
      const distance = Math.max(1, Phaser.Math.Distance.Between(current.x, current.y, player.x, player.y));
      const travel = Math.max(0, distance - 145);
      candidates.push({ x: current.x + (player.x - current.x) / distance * travel, y: current.y + (player.y - current.y) / distance * travel });
    } else if (state === 'flee') {
      const distance = Math.max(1, Phaser.Math.Distance.Between(current.x, current.y, player.x, player.y));
      for (let attempt = 0; attempt < animalSimulationConfig.targetAttempts; attempt += 1) {
        const travel = 360 + animal.random() * 420; const side = (animal.random() - 0.5) * 280;
        const dx = (current.x - player.x) / distance; const dy = (current.y - player.y) / distance;
        candidates.push({ x: current.x + dx * travel - dy * side, y: current.y + dy * travel + dx * side });
      }
    } else if (territories.length && animal.behavior.mode !== 'wanderer') {
      for (let attempt = 0; attempt < animalSimulationConfig.targetAttempts; attempt += 1) candidates.push(randomPointInTerritory(territories[Math.floor(animal.random() * territories.length)], animal.random));
    } else {
      const origin = animal.behavior.mode === 'resident' || animal.behavior.mode === 'territorial' ? animal.object : current;
      const radius = animal.behavior.mode === 'wanderer' ? 1250 : animalSimulationConfig.residentRadius;
      for (let attempt = 0; attempt < animalSimulationConfig.targetAttempts; attempt += 1) {
        const angle = animal.random() * Math.PI * 2; const distance = 100 + Math.sqrt(animal.random()) * radius;
        candidates.push({ x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance });
      }
    }
    const valid = candidates.map(clampAnimalPoint).filter(insideAllowed).filter(point => isAgentWalkable(point, worldConfig.navigation, this.obstacles));
    if (valid.length) return state === 'flee'
      ? valid.reduce((best, point) => Phaser.Math.Distance.Between(point.x, point.y, player.x, player.y) > Phaser.Math.Distance.Between(best.x, best.y, player.x, player.y) ? point : best)
      : valid[0];
    const fallback = nearestWalkable({ x: animal.object.x, y: animal.object.y }, worldConfig.navigation, this.obstacles);
    return fallback && insideAllowed(fallback) ? fallback : null;
  }

  private move(animal: RuntimeAnimal, delta: number) {
    const target = animal.route[0];
    if (!target) { this.stop(animal, 'idle'); return; }
    const dx = target.x - animal.sprite.x; const dy = target.y - animal.sprite.y; const distance = Math.hypot(dx, dy);
    if (distance <= 7) {
      animal.sprite.setPosition(target.x, target.y); animal.route.shift();
      if (!animal.route.length) this.stop(animal, animal.state === 'flee' || animal.state === 'approach' ? 'idle' : (animal.random() < 0.35 && animal.behavior.allowRest ? 'sit' : 'idle'));
      return;
    }
    const speed = animal.state === 'walk' ? animal.behavior.walkSpeed : animal.behavior.runSpeed;
    const travel = Math.min(distance, speed * delta / 1000);
    animal.sprite.setPosition(animal.sprite.x + dx / distance * travel, animal.sprite.y + dy / distance * travel).setDepth(animal.sprite.y);
    setAnimalDirection(animal.sprite, dx);
    const moved = Phaser.Math.Distance.Between(animal.lastPosition.x, animal.lastPosition.y, animal.sprite.x, animal.sprite.y);
    animal.stuckMs = moved < 0.25 ? animal.stuckMs + delta : 0;
    animal.lastPosition = { x: animal.sprite.x, y: animal.sprite.y };
    if (animal.stuckMs >= animalSimulationConfig.stuckTimeoutMs) this.stop(animal, 'idle');
  }
}
