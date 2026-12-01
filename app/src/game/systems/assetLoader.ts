import Phaser from 'phaser';
import { assetsConfig, playerConfig, vegetationTypesConfig } from '../../config';

export function preloadPlayer(scene:Phaser.Scene){
  preloadPlayerSprites(scene);
  Object.entries(assetsConfig.objects).forEach(([key,url])=>{
    if(!scene.textures.exists(key))scene.load.image(key,url);
  });
}

export function preloadPlayerSprites(scene:Phaser.Scene){
  Object.entries(assetsConfig.spritesheets).forEach(([key,url])=>{
    if(!scene.textures.exists(key))scene.load.spritesheet(key,url,{frameWidth:playerConfig.frame.width,frameHeight:playerConfig.frame.height});
  });
  scene.load.on('loaderror',(file:Phaser.Loader.File)=>console.error(`[assets] Failed to load ${file.key}: ${file.url}`));
}

export function preloadGroundSurfaceTextures(scene: Phaser.Scene) {
  Object.entries(assetsConfig.ground).forEach(([key, url]) => {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  });
}

export function preloadPathSurfaceTextures(scene: Phaser.Scene) {
  Object.entries(assetsConfig.paths).forEach(([key, url]) => {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  });
}

export function preloadWaterTextures(scene: Phaser.Scene) {
  Object.entries(assetsConfig.water).forEach(([key, url]) => {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  });
}

export function preloadCottageTexture(scene: Phaser.Scene) {
  if (!scene.textures.exists('cottage')) scene.load.image('cottage', assetsConfig.images.cottage);
}

export function preloadWorkshopTexture(scene: Phaser.Scene) {
  if (!scene.textures.exists('workshop')) scene.load.image('workshop', assetsConfig.images.workshop);
}

export function preloadBridgeTexture(scene: Phaser.Scene) {
  if (!scene.textures.exists('meadowBridge')) scene.load.image('meadowBridge', assetsConfig.objects.meadowBridge);
}

export function preloadWorldLocationTextures(scene: Phaser.Scene) {
  (['analyticsPavilion', 'cinemaPavilion', 'snakeArcade', 'moneyButton', 'uselessBox', 'githubTerminal', 'warehouseTerminal'] as const).forEach(key => {
    if (!scene.textures.exists(key)) scene.load.image(key, assetsConfig.objects[key]);
  });
}

export function preloadVegetationTextures(scene: Phaser.Scene) {
  Object.entries(assetsConfig.vegetation).forEach(([key, url]) => {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  });
  Object.values(vegetationTypesConfig).forEach(type => {
    if (!type.animation.enabled || scene.textures.exists(type.animation.sheet)) return;
    scene.load.spritesheet(type.animation.sheet, assetsConfig.vegetationAnimations[type.animation.sheet], {
      frameWidth: type.animation.frameWidth,
      frameHeight: type.animation.frameHeight,
      endFrame: type.animation.frameCount - 1,
    });
  });
}
