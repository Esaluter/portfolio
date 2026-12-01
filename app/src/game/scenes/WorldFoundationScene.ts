import Phaser from 'phaser';
import { cameraConfig, playerConfig, WORLD_LAYER_IDS, worldConfig, type CollisionRect, type Point, type WorldLayerId } from '../../config';
import { emitGameEvent, onGameEvent } from '../events';
import { GroundRenderer } from '../systems/GroundRenderer';
import { clampToWorld, minimumCoverZoom } from '../systems/worldGeometry';
import { agentSegmentIsWalkable, findPath, nearestWalkable } from '../systems/pathfinding';
import { readPerformanceDiagnosticFlags } from '../systems/performanceDiagnostics';
import { WorldObjectInteractions } from '../systems/worldObjectInteractions';
import { playerAnimationSpeed, playerMovementSpeed } from '../systems/playerMovement';
import { readFoundationPosition } from '../systems/foundationReturnState';
import { WorldEditorController } from '../systems/WorldEditorController';
import { nearbyTextures, playerTextures, PREFETCH_MARGIN, requiredStartupTextures, startupTextures, worldViewAt } from '../systems/worldAssetPlan';
import { queueWorldTexture, WorldTextureLoader } from '../systems/WorldTextureLoader';
import type { EditorLayout } from '../systems/worldEditorModel';

export class WorldFoundationScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private shiftKey!: Phaser.Input.Keyboard.Key;
  private route: Point[] = [];
  private obstacles: CollisionRect[] = [];
  private baseObstacles: CollisionRect[] = [];
  private layers!: Record<WorldLayerId, Phaser.GameObjects.Container>;
  private interactions?: WorldObjectInteractions;
  private editorController?: WorldEditorController;
  private groundRenderer?: GroundRenderer;
  private textureLoader = new WorldTextureLoader(this, () => this.refreshVisuals());
  private initialPosition: Point = worldConfig.spawn;
  private lastStreamAt = -Infinity;
  private groundEnabled = true;
  private locked = false;
  private lastUiEmit = -Infinity;
  private lastUiState?: { x: number; y: number; viewX: number; viewY: number };

  private assetLoadFailed = false;

  constructor(private readonly layout: EditorLayout) { super(worldConfig.id); }

  preload() {
    this.game.events.emit('world-load-state', { stage: 'assets', progress: 0 });
    this.assetLoadFailed = false;
    this.initialPosition = readFoundationPosition(false);
    this.groundEnabled = readPerformanceDiagnosticFlags().ground;
    const view = worldViewAt(this.initialPosition, this.scale.width, this.scale.height);
    const required = new Set(requiredStartupTextures(view, this.groundEnabled).map(texture => texture.key));
    const onProgress = (progress: number) => {
      if (!this.assetLoadFailed) this.game.events.emit('world-load-state', { stage: 'assets', progress });
    };
    const onError = (file: Phaser.Loader.File) => {
      if (!required.has(file.key)) {
        this.textureLoader.recordFailure(file.key);
        return;
      }
      this.assetLoadFailed = true;
      this.game.events.emit('world-load-error', `Не удалось загрузить обязательный ресурс: ${file.key}`);
    };
    this.load.on(Phaser.Loader.Events.PROGRESS, onProgress);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.load.off(Phaser.Loader.Events.PROGRESS, onProgress);
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
    });
    for (const texture of startupTextures(this.layout, view, this.groundEnabled)) {
      queueWorldTexture(this, texture, required.has(texture.key) ? 12_000 : 5_000);
    }
  }

  create() {
    if (!this.assetLoadFailed) this.finishCreate(this.layout);
  }

  private finishCreate(layout: EditorLayout) {
    try {
    this.game.events.emit('world-load-state', { stage: 'world', progress: 1 });
    this.physics.world.setBounds(worldConfig.x, worldConfig.y, worldConfig.width, worldConfig.height);
    this.cameras.main.setBounds(worldConfig.x, worldConfig.y, worldConfig.width, worldConfig.height);
    this.layers = Object.fromEntries(WORLD_LAYER_IDS.map(id => [id, this.add.container(0, 0).setDepth(worldConfig.layers[id])])) as Record<WorldLayerId, Phaser.GameObjects.Container>;
    this.layers.ground.add(this.add.rectangle(worldConfig.x, worldConfig.y, worldConfig.width, worldConfig.height, 0xd69a43).setOrigin(0));
    if (this.groundEnabled) {
      this.groundRenderer = new GroundRenderer(this, this.layers.ground);
      this.groundRenderer.create();
    }
    this.baseObstacles = [];
    this.obstacles = [...this.baseObstacles];
    this.editorController = new WorldEditorController(
      this,
      layout,
      this.baseObstacles,
      editorObstacles => { this.obstacles = [...this.baseObstacles, ...editorObstacles]; },
      this.setEditorActive,
      this.textureLoader,
      worldViewAt(this.initialPosition, this.scale.width, this.scale.height),
      () => this.interactions?.setInteractions(this.editorController?.interactions ?? []),
      () => this.player ? { x: this.player.x, y: this.player.y } : worldConfig.spawn,
    ).create();

    const initialPosition = this.initialPosition;
    this.player = this.physics.add.sprite(initialPosition.x, initialPosition.y, 'raccoon-idle', 0)
      .setScale(playerConfig.scale).setOrigin(0.5, 0.86).setDepth(initialPosition.y);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(playerConfig.body.width, playerConfig.body.height)
      .setOffset(playerConfig.body.offsetX, playerConfig.body.offsetY).setCollideWorldBounds(true);
    const stopAtObstacle = () => { this.route = []; this.player.setVelocity(0); };
    this.physics.add.collider(this.player, this.editorController.colliders, stopAtObstacle);

    this.createAnimations();
    this.player.play('idle');
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as Record<string, Phaser.Input.Keyboard.Key>;
    this.shiftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.interactions = new WorldObjectInteractions(this, this.editorController.interactions);
    this.game.events.on('ui-lock', this.setLocked, this);
    const stopTeleportListener = onGameEvent('game:teleport', this.teleportTo);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.locked || pointer.event.target !== this.game.canvas) return;
      const point = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      const clamped = clampToWorld(point, worldConfig, { halfWidth: playerConfig.body.width / 2, halfHeight: playerConfig.body.height / 2 });
      const start = { x: this.player.x, y: this.player.y };
      this.route = agentSegmentIsWalkable(start, clamped, worldConfig.navigation, this.obstacles)
        ? [clamped]
        : findPath(start, clamped, this.obstacles, worldConfig).slice(1);
    });

    this.applyCameraZoom();
    this.cameras.main
      .startFollow(this.player, true, cameraConfig.lerpX, cameraConfig.lerpY, cameraConfig.followOffset.x, cameraConfig.followOffset.y)
      .setDeadzone(cameraConfig.deadzone.width, cameraConfig.deadzone.height)
      .setRoundPixels(cameraConfig.roundPixels)
      .centerOn(this.player.x, this.player.y);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyCameraZoom, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applyCameraZoom, this);
      this.editorController?.destroy();
      this.textureLoader.destroy();
      this.groundRenderer?.destroy();
      this.interactions?.destroy();
      this.game.events.off('ui-lock', this.setLocked, this);
      stopTeleportListener();
    });
    this.emitPosition(true);
    readFoundationPosition();
    performance.mark('portfolio-world-ready');
    this.game.events.emit('world-load-state', { stage: 'ready', progress: 1 });
    this.game.events.emit('world-ready');
    } catch (error) {
      console.error('[startup] Не удалось создать мир', error);
      this.game.events.emit('world-load-error', error instanceof Error ? error.message : 'Не удалось создать мир');
    }
  }

  update(time: number, delta: number) {
    if (!this.player || !this.cursors || !this.wasd || !this.shiftKey) return;
    if (time - this.lastStreamAt >= 250) {
      this.lastStreamAt = time;
      this.streamView(this.cameras.main.worldView);
    }
    this.editorController?.update(delta);
    if (this.locked) {
      this.player.setVelocity(0);
      this.interactions?.update({ x: this.player.x, y: this.player.y }, true);
      this.emitPosition();
      return;
    }
    const running = this.shiftKey.isDown;
    const speed = playerMovementSpeed(running);
    const direction = new Phaser.Math.Vector2(
      Number(this.cursors.right.isDown || this.wasd.D.isDown) - Number(this.cursors.left.isDown || this.wasd.A.isDown),
      Number(this.cursors.down.isDown || this.wasd.S.isDown) - Number(this.cursors.up.isDown || this.wasd.W.isDown),
    );
    if (direction.lengthSq()) {
      this.route = [];
      direction.normalize();
      this.player.setVelocity(direction.x * speed, direction.y * speed);
    } else if (this.route.length) {
      const target = this.route[0];
      const delta = new Phaser.Math.Vector2(target.x - this.player.x, target.y - this.player.y);
      if (delta.length() <= playerConfig.arrivalDistance) {
        this.route.shift();
        this.player.setVelocity(0);
      } else {
        delta.normalize();
        this.player.setVelocity(delta.x * speed, delta.y * speed);
      }
    } else this.player.setVelocity(0);

    const moving = this.player.body!.velocity.lengthSq() > 1;
    this.player.setDepth(this.player.y);
    if (moving) {
      this.player.play(this.player.body!.velocity.x < -4 ? 'runLeft' : 'runRight', true);
      this.player.anims.timeScale = playerAnimationSpeed(running);
    } else {
      this.player.play('idle', true);
      this.player.anims.timeScale = 1;
    }
    this.interactions?.update({ x: this.player.x, y: this.player.y }, false);
    this.emitPosition();
  }

  private setLocked(locked: boolean) {
    this.locked = locked;
    if (locked) {
      this.route = [];
      this.player?.setVelocity(0);
    }
  }

  private teleportTo = (target: Point) => {
    const safe = nearestWalkable(target, worldConfig.navigation, this.obstacles);
    if (!safe || !this.player) return;
    this.route = [];
    this.player.setVelocity(0);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.reset(safe.x, safe.y);
    this.player.setPosition(safe.x, safe.y).setDepth(safe.y);
    this.cameras.main.centerOn(safe.x, safe.y);
    this.streamView(worldViewAt(safe, this.scale.width, this.scale.height));
    this.emitPosition(true);
  };

  private setEditorActive = (active: boolean) => {
    if (active) this.cameras.main.stopFollow();
    else if (this.player) this.cameras.main.startFollow(this.player, true, cameraConfig.lerpX, cameraConfig.lerpY, cameraConfig.followOffset.x, cameraConfig.followOffset.y)
      .setDeadzone(cameraConfig.deadzone.width, cameraConfig.deadzone.height);
  };

  private applyCameraZoom() {
    const cover = minimumCoverZoom({ width: this.scale.width, height: this.scale.height }, worldConfig);
    this.cameras.main.setZoom(Math.max(cameraConfig.zoom, cover));
  }

  private streamView(view: CollisionRect) {
    const controller = this.editorController;
    if (!controller || view.width <= 0 || view.height <= 0) return;
    controller.refreshVisuals(view);
    if (this.load.isLoading()) return;
    this.textureLoader.update([...nearbyTextures(controller.layout, view, PREFETCH_MARGIN, this.groundEnabled), ...playerTextures]);
  }

  private refreshVisuals() {
    this.groundRenderer?.create();
    this.createAnimations();
    const view = this.cameras.main.worldView;
    if (view.width > 0 && view.height > 0) this.editorController?.refreshVisuals(view);
  }

  private emitPosition(force = false) {
    if (!force && this.time.now - this.lastUiEmit < 120) return;
    const view = this.cameras.main.worldView;
    const state = { x: this.player.x, y: this.player.y, viewX: view.x, viewY: view.y };
    if (!force && this.lastUiState
      && Math.abs(state.x - this.lastUiState.x) < 0.25
      && Math.abs(state.y - this.lastUiState.y) < 0.25
      && Math.abs(state.viewX - this.lastUiState.viewX) < 0.25
      && Math.abs(state.viewY - this.lastUiState.viewY) < 0.25) return;
    this.lastUiEmit = this.time.now;
    this.lastUiState = state;
    emitGameEvent('ui:position', {
      sceneId: worldConfig.id,
      x: this.player.x,
      y: this.player.y,
      width: worldConfig.width,
      height: worldConfig.height,
      view: { x: view.x, y: view.y, width: view.width, height: view.height },
    });
  }

  private createAnimations() {
    Object.entries(playerConfig.animations).forEach(([key, definition]) => {
      if (this.anims.exists(key) || !this.textures.exists(definition.asset)) return;
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(definition.asset, { start: 0, end: definition.frames - 1 }), frameRate: definition.frameRate, repeat: definition.repeat });
    });
  }
}
