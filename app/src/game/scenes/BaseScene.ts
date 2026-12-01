import Phaser from 'phaser';
import { cameraConfig, getSceneConfig, playerConfig, projectsConfig, type EffectsQuality, type InteractionConfig, type ProjectId, type SceneId } from '../../config';
import { emitGameEvent } from '../events';
import { agentSegmentIsWalkable, findPath, isAgentWalkable } from '../systems/pathfinding';
import { resolveSpawn, saveTransition } from '../systems/transitionState';
import { audioManager } from '../systems/audioManager';
import { loadSave, patchSave } from '../systems/saveState';
import { NavigationDebug } from '../systems/navigationDebug';
import { launchProject } from '../systems/projectLauncher';
import { WorldEvents } from '../systems/worldEvents';
import { InteractiveObjects } from '../systems/interactiveObjects';
import { selectNearestReachableInteraction } from '../systems/interactionSelection';
import { LivingWorldEngine,resolveEffectsQuality } from '../systems/livingWorldEngine';

export abstract class BaseScene extends Phaser.Scene {
  protected sceneId!: SceneId;
  protected player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private route: { x: number; y: number }[] = [];
  private nearest: InteractionConfig | null = null;
  private locked = false;
  private lastWalkable = { x: 0, y: 0 };
  private lastSavedAt = 0;
  private lastStepAt = 0;
  private debug?:NavigationDebug;
  private worldEvents?:WorldEvents;
  private interactiveObjects?:InteractiveObjects;
  private preferredZoom:number=cameraConfig.zoom;
  private viewportKey='';
  private livingWorld?:LivingWorldEngine;

  protected createWorld(sceneId: SceneId, entrance?: string, restored?: {x:number;y:number}, camera?: {scrollX:number;scrollY:number;zoom:number}) {
    this.sceneId = sceneId;
    audioManager.setScene(sceneId);
    const config = getSceneConfig(sceneId);
    this.physics.world.setBounds(0, 0, config.width, config.height);
    this.cameras.main.setBounds(0, 0, config.width, config.height);
    this.createEnvironment();
    this.livingWorld=new LivingWorldEngine(this,config.effects??[],this.resolveEffectsQuality(loadSave()?.effects??'full'));
    this.interactiveObjects=new InteractiveObjects(this,config.interactions,loadSave()?.findings??[]);
    this.worldEvents=new WorldEvents(this,config.interactions.filter(item=>item.kind==='finding'));
    const fallback = resolveSpawn(sceneId, entrance); const spawn = restored && isAgentWalkable(restored,config.navigation,config.collisions) ? restored : fallback;
    this.player = this.physics.add.sprite(spawn.x, spawn.y, 'raccoon-idle', 0).setScale(playerConfig.scale).setOrigin(.5,.86).setDepth(spawn.y+1);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(playerConfig.body.width, playerConfig.body.height).setOffset(playerConfig.body.offsetX, playerConfig.body.offsetY).setCollideWorldBounds(true);
    this.createAnimations();
    this.player.play('idle');
    this.lastWalkable={x:spawn.x,y:spawn.y};
    const obstacles = this.physics.add.staticGroup();
    config.collisions.forEach((o) => {
      const zone = this.add.rectangle(o.x + o.width / 2, o.y + o.height / 2, o.width, o.height, 0x000000, 0);
      this.physics.add.existing(zone, true); obstacles.add(zone);
    });
    this.physics.add.collider(this.player, obstacles, () => { this.route = []; });
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as Record<string, Phaser.Input.Keyboard.Key>;
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.locked || pointer.event.target !== this.game.canvas) return;
      const worldPoint = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      this.route = findPath({ x: this.player.x, y: this.player.y }, { x: worldPoint.x, y: worldPoint.y }, config.collisions, config).slice(1);
      if (!this.route.length) emitGameEvent('ui:toast', { messageKey: 'toast.unreachable' });
    });
    this.game.events.on('ui-lock', this.setLocked, this);
    this.game.events.on('effects-toggle',this.setEffects,this);
    this.preferredZoom=camera?.zoom??cameraConfig.zoom;
    this.applySafeCameraZoom(config.width,config.height);
    this.cameras.main.startFollow(this.player, true, cameraConfig.lerpX, cameraConfig.lerpY, cameraConfig.followOffset.x, cameraConfig.followOffset.y).setDeadzone(cameraConfig.deadzone.width, cameraConfig.deadzone.height).setRoundPixels(cameraConfig.roundPixels);
    if(camera)this.cameras.main.setScroll(camera.scrollX,camera.scrollY);
    emitGameEvent('ui:place', { titleKey: config.titleKey });
    if(import.meta.env.DEV&&new URLSearchParams(location.search).get('debug')==='1')this.debug=new NavigationDebug(this,config);
    patchSave({scene:sceneId,position:spawn,visited:Array.from(new Set([...(loadSave()?.visited??[]),sceneId]))});
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.game.events.off('ui-lock', this.setLocked, this);this.game.events.off('effects-toggle',this.setEffects,this);this.debug?.destroy();this.interactiveObjects?.destroy();this.livingWorld?.destroy(); emitGameEvent('ui:prompt', { labelKey: null }); });
  }

  protected abstract createEnvironment(): void;

  private setLocked(locked: boolean) { this.locked = locked; if (locked) this.player?.setVelocity(0); }
  private resolveEffectsQuality(requested:EffectsQuality){const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;return resolveEffectsQuality(requested,reduced,globalThis.devicePixelRatio??1,this.scale.width);}
  private setEffects(requested:EffectsQuality|boolean){const quality=typeof requested==='boolean'?(requested?'full':'off'):requested;this.livingWorld?.setQuality(this.resolveEffectsQuality(quality));}
  private applySafeCameraZoom(worldWidth:number,worldHeight:number){
    const viewport=`${this.scale.width}:${this.scale.height}`;if(viewport===this.viewportKey)return;
    this.viewportKey=viewport;
    const coverZoom=Math.max(this.scale.width/worldWidth,this.scale.height/worldHeight);
    this.cameras.main.setZoom(Math.max(this.preferredZoom,coverZoom));
  }

  private createAnimations() {
    Object.entries(playerConfig.animations).forEach(([key, def]) => {
      if (this.anims.exists(key)) return;
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(def.asset, { start: 0, end: def.frames - 1 }), frameRate: def.frameRate, repeat: def.repeat });
    });
  }

  update() {
    if (!this.player || this.locked) return;
    const config = getSceneConfig(this.sceneId);
    this.applySafeCameraZoom(config.width,config.height);
    const current={x:this.player.x,y:this.player.y};if(isAgentWalkable(current,config.navigation,config.collisions)&&agentSegmentIsWalkable(this.lastWalkable,current,config.navigation,config.collisions,5))this.lastWalkable=current;else{this.player.setPosition(this.lastWalkable.x,this.lastWalkable.y).setVelocity(0);this.route=[];}
    const left = this.cursors.left.isDown || this.wasd.A.isDown; const right = this.cursors.right.isDown || this.wasd.D.isDown;
    const up = this.cursors.up.isDown || this.wasd.W.isDown; const down = this.cursors.down.isDown || this.wasd.S.isDown;
    const direction = new Phaser.Math.Vector2(Number(right)-Number(left), Number(down)-Number(up));
    if (direction.lengthSq()) { this.route = []; direction.normalize(); this.player.setVelocity(direction.x*playerConfig.speed, direction.y*playerConfig.speed); }
    else if (this.route.length) {
      const target = this.route[0]; const delta = new Phaser.Math.Vector2(target.x-this.player.x, target.y-this.player.y);
      if (delta.length() <= playerConfig.arrivalDistance) { this.route.shift(); this.player.setVelocity(0); }
      else { delta.normalize(); this.player.setVelocity(delta.x*playerConfig.speed, delta.y*playerConfig.speed); }
    } else this.player.setVelocity(0);
    const moving = this.player.body!.velocity.lengthSq() > 1;
    this.player.setDepth(this.player.y+1);
    if(moving&&this.time.now-this.lastStepAt>360){audioManager.cue('step');this.lastStepAt=this.time.now;}
    if (moving) this.player.play(this.player.body!.velocity.x < -4 ? 'runLeft' : 'runRight', true); else if(!this.player.anims.isPlaying||['idle','runLeft','runRight'].includes(this.player.anims.currentAnim?.key??''))this.player.play('idle', true);
    this.nearest=selectNearestReachableInteraction({x:this.player.x,y:this.player.y},config.interactions,config.navigation,config.collisions);
    this.interactiveObjects?.setActive(this.nearest?.id??null);
    emitGameEvent('ui:prompt', { labelKey: this.nearest?.labelKey ?? null });
    const view=this.cameras.main.worldView;
    emitGameEvent('ui:position',{sceneId:this.sceneId,x:this.player.x,y:this.player.y,width:config.width,height:config.height,view:{x:view.x,y:view.y,width:view.width,height:view.height}});
    if(this.time.now-this.lastSavedAt>800){patchSave({scene:this.sceneId,position:{x:this.player.x,y:this.player.y},camera:{scrollX:this.cameras.main.scrollX,scrollY:this.cameras.main.scrollY,zoom:this.cameras.main.zoom}});this.lastSavedAt=this.time.now;}
    this.debug?.update({x:this.player.x,y:this.player.y},this.route,this.route.at(-1));
    this.worldEvents?.update(this.player.x,this.player.y);
    this.livingWorld?.update();
    if (Phaser.Input.Keyboard.JustDown(this.interactKey) && this.nearest) this.activate(this.nearest);
  }

  private activate(item: InteractionConfig) {
    this.route = []; this.player.setVelocity(0);
    if (item.kind === 'panel' || item.kind === 'secret' || item.kind==='finding') { audioManager.cue(item.kind==='secret'||item.kind==='finding'?'secret':'interact');this.player.play(item.reaction??(item.kind === 'secret' ? 'action' : 'wave'));if(item.kind==='finding'){const findings=Array.from(new Set([...(loadSave()?.findings??[]),item.id]));patchSave({findings});this.interactiveObjects?.markFound(item.id);emitGameEvent('ui:panel',{panel:'findings'});emitGameEvent('ui:toast',{messageKey:'toast.finding'});return;}emitGameEvent('ui:panel', { panel: item.panel ?? null }); if (item.kind === 'secret'){const secrets=Array.from(new Set([...(loadSave()?.secrets??[]),item.id]));patchSave({secrets});emitGameEvent('ui:toast', { messageKey: 'toast.secret' });} return; }
    if (item.kind === 'scene' && item.targetScene) {
      const returnEntrance = item.id === 'exit' ? 'portal' : item.id;
      audioManager.cue('transition');saveTransition({ scene: item.targetScene, entrance: item.targetEntrance ?? 'entry', sourceScene: this.sceneId });
      this.cameras.main.fadeOut(280, 8, 21, 19, (_camera: Phaser.Cameras.Scene2D.Camera, progress: number) => { if (progress === 1) this.scene.start(item.targetScene!, { entrance: item.targetEntrance, returnEntrance }); });
      return;
    }
    if(item.kind==='external'&&item.href&&item.href in projectsConfig)launchProject(item.href as ProjectId,{scene:this.sceneId,entrance:Object.keys(getSceneConfig(this.sceneId).entrances)[0],position:{x:this.player.x,y:this.player.y},camera:{scrollX:this.cameras.main.scrollX,scrollY:this.cameras.main.scrollY,zoom:this.cameras.main.zoom},language:document.documentElement.lang==='en'?'en':'ru'});
  }
}
