import Phaser from 'phaser';
import { catalogTextures, type WorldTexture } from './worldAssetPlan';

export function queueWorldTexture(scene: Phaser.Scene, texture: WorldTexture, timeout = 30_000) {
  const config = { key: texture.key, url: texture.url, xhrSettings: { responseType: 'blob' as const, timeout } };
  if (texture.frames) scene.load.spritesheet({ ...config, frameConfig: texture.frames });
  else scene.load.image(config);
}

export class WorldTextureLoader {
  private failures = new Map<string, { count: number; retryAt: number }>();
  private catalogDone?: (loaded: boolean) => void;
  private stopped = false;

  constructor(private scene: Phaser.Scene, private refresh: () => void) {}

  recordFailure(key: string) {
    const count = (this.failures.get(key)?.count ?? 0) + 1;
    this.failures.set(key, { count, retryAt: Date.now() + 4_000 });
  }

  loadCatalog(done: (loaded: boolean) => void) {
    this.failures.clear();
    this.catalogDone = done;
    this.update([]);
  }

  update(nearby: readonly WorldTexture[]) {
    if (this.stopped || this.scene.load.isLoading()) return;
    const catalog = this.catalogDone;
    const missing = (catalog ? catalogTextures : nearby).filter(texture => !this.scene.textures.exists(texture.key));
    const batch = missing.filter(texture => {
      const failure = this.failures.get(texture.key);
      return !failure || (!catalog && failure.count < 2 && failure.retryAt <= Date.now());
    }).slice(0, catalog ? 12 : 4);
    if (!batch.length) {
      if (catalog) {
        this.catalogDone = undefined;
        catalog(!missing.length);
      }
      return;
    }
    for (const texture of batch) queueWorldTexture(this.scene, texture);
    this.scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onError);
    this.scene.load.once(Phaser.Loader.Events.COMPLETE, this.onComplete);
    this.scene.load.start();
  }

  private onError = (file: Phaser.Loader.File) => {
    this.recordFailure(file.key);
    console.warn(`[world] Не удалось загрузить текстуру: ${file.key}`);
  };

  private onComplete = () => {
    this.scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onError);
    if (this.stopped) return;
    this.refresh();
    if (this.catalogDone) this.update([]);
  };

  destroy() {
    this.stopped = true;
    this.catalogDone = undefined;
    this.scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onError);
    this.scene.load.off(Phaser.Loader.Events.COMPLETE, this.onComplete);
  }
}
