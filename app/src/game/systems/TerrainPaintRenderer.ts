import Phaser from 'phaser';
import { biomeTransitionMaterials, worldConfig, type CollisionRect } from '../../config';
import {
  BIOME_TRANSITION_CHUNK_SIZE, interpolateTransitionPoints, strokeIntersectsChunk, transitionStrokeChunkKeys, transitionChunkInView,
} from './biomeTransitions';
import { editorTerrainStrokes, type EditorLayout, type EditorTerrainStroke } from './worldEditorModel';

const TERRAIN_PAINT_DEPTH = worldConfig.layers.ground + 4.5;
type Chunk = { image: Phaser.GameObjects.Image; textureKey: string };

/** Flattens free-paint strokes chronologically into only the affected transparent 512px chunks. */
export class TerrainPaintRenderer {
  private chunks = new Map<string, Chunk>();
  private layout?: EditorLayout;
  private strokes: EditorTerrainStroke[] = [];
  private pending = new Set<string>();

  constructor(private scene: Phaser.Scene) {}

  sync(layout: EditorLayout, view: CollisionRect) {
    if (layout !== this.layout) this.setLayout(layout);
    let rendered = 0;
    for (const key of this.pending) {
      if (!transitionChunkInView(key, view) || !this.renderChunk(key, this.strokes)) continue;
      this.pending.delete(key);
      if (++rendered === 2) break;
    }
  }

  private setLayout(layout: EditorLayout) {
    this.layout = layout;
    const strokes = editorTerrainStrokes(layout);
    let commonPrefix = 0;
    while (commonPrefix < strokes.length && commonPrefix < this.strokes.length
      && JSON.stringify(strokes[commonPrefix]) === JSON.stringify(this.strokes[commonPrefix])) commonPrefix += 1;
    const affectedKeys = new Set([
      ...this.strokes.slice(commonPrefix).flatMap(stroke => transitionStrokeChunkKeys(stroke)),
      ...strokes.slice(commonPrefix).flatMap(stroke => transitionStrokeChunkKeys(stroke)),
    ]);
    this.strokes = strokes;
    affectedKeys.forEach(key => { this.destroyChunk(key); this.pending.add(key); });
  }

  private renderChunk(key: string, strokes: readonly EditorTerrainStroke[]) {
    const [column, row] = key.split(':').map(Number);
    const chunkX = worldConfig.x + column * BIOME_TRANSITION_CHUNK_SIZE;
    const chunkY = worldConfig.y + row * BIOME_TRANSITION_CHUNK_SIZE;
    const width = Math.min(BIOME_TRANSITION_CHUNK_SIZE, worldConfig.maxX - chunkX);
    const height = Math.min(BIOME_TRANSITION_CHUNK_SIZE, worldConfig.maxY - chunkY);
    if (width <= 0 || height <= 0) return true;
    const relevant = strokes.filter(stroke => strokeIntersectsChunk(stroke, chunkX, chunkY));
    if (!relevant.length) return true;
    if (relevant.some(stroke => stroke.tool !== 'erase' && !this.scene.textures.exists(biomeTransitionMaterials[stroke.material].texture))) return false;
    const textureKey = `terrain-paint-${column}-${row}`;
    const texture = this.scene.textures.createCanvas(textureKey, width, height);
    if (!texture) return;
    const output = texture.context;
    const brushMask = this.createCanvas(width, height); const maskContext = brushMask.getContext('2d');
    if (!maskContext) { this.scene.textures.remove(textureKey); return; }
    relevant.forEach(stroke => {
      maskContext.globalCompositeOperation = 'source-over';
      maskContext.clearRect(0, 0, width, height);
      this.drawMask(maskContext, stroke, chunkX, chunkY);
      if (stroke.tool === 'erase') {
        output.globalCompositeOperation = 'destination-out';
        output.drawImage(brushMask, 0, 0);
        output.globalCompositeOperation = 'source-over';
        return;
      }
      const material = biomeTransitionMaterials[stroke.material];
      const source = this.scene.textures.get(material.texture).getSourceImage() as CanvasImageSource;
      if (!source) return;
      const painted = this.createCanvas(width, height); const paintedContext = painted.getContext('2d');
      if (!paintedContext) return;
      this.drawWorldAlignedTexture(paintedContext, source, chunkX, chunkY, width, height, material.worldScale);
      paintedContext.globalCompositeOperation = 'destination-in';
      paintedContext.drawImage(brushMask, 0, 0);
      paintedContext.globalCompositeOperation = 'source-over';
      output.globalCompositeOperation = 'source-over';
      output.drawImage(painted, 0, 0);
    });
    output.globalCompositeOperation = 'source-over';
    texture.refresh(); texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const image = this.scene.add.image(chunkX, chunkY, textureKey).setOrigin(0).setDepth(TERRAIN_PAINT_DEPTH);
    this.chunks.set(key, { image, textureKey });
    return true;
  }

  private drawMask(context: CanvasRenderingContext2D, stroke: EditorTerrainStroke, chunkX: number, chunkY: number) {
    const radius = stroke.size / 2;
    const innerRadius = radius * Math.min(0.98, Math.max(0, 1 - stroke.softness));
    interpolateTransitionPoints(stroke.points, stroke.size).forEach(point => {
      const x = point.x - chunkX; const y = point.y - chunkY;
      const gradient = context.createRadialGradient(x, y, innerRadius, x, y, radius);
      gradient.addColorStop(0, `rgba(255,255,255,${stroke.intensity})`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient;
      context.fillRect(x - radius, y - radius, stroke.size, stroke.size);
    });
  }

  private drawWorldAlignedTexture(
    context: CanvasRenderingContext2D, source: CanvasImageSource, chunkX: number, chunkY: number,
    width: number, height: number, scale: number,
  ) {
    const dimensions = source as { width: number; height: number };
    const textureWidth = dimensions.width * scale; const textureHeight = dimensions.height * scale;
    if (!textureWidth || !textureHeight) return;
    const startX = Math.floor(chunkX / textureWidth) * textureWidth - chunkX;
    const startY = Math.floor(chunkY / textureHeight) * textureHeight - chunkY;
    for (let y = startY; y < height; y += textureHeight) for (let x = startX; x < width; x += textureWidth) {
      context.drawImage(source, x, y, textureWidth, textureHeight);
    }
  }

  private createCanvas(width: number, height: number) {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; return canvas;
  }
  private clearChunks() { [...this.chunks.keys()].forEach(key => this.destroyChunk(key)); }
  private destroyChunk(key: string) {
    const chunk = this.chunks.get(key); if (!chunk) return;
    chunk.image.destroy(); this.scene.textures.remove(chunk.textureKey); this.chunks.delete(key);
  }
  destroy() { this.clearChunks(); this.layout = undefined; this.strokes = []; this.pending.clear(); }
}
