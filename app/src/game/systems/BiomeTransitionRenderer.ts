import Phaser from 'phaser';
import {
  biomeTransitionMaterials, biomeTransitionPair, groundBiomeAt, worldConfig, type BiomeTransitionMaterialId, type CollisionRect,
} from '../../config';
import {
  BIOME_TRANSITION_CHUNK_SIZE, interpolateTransitionPoints, strokeIntersectsChunk, transitionStrokeChunkKeys, transitionChunkInView,
} from './biomeTransitions';
import { editorBiomeStrokes, type EditorBiomePair, type EditorBiomeStroke, type EditorLayout } from './worldEditorModel';
import { strokeTextureKeys } from './worldAssetPlan';

const TRANSITION_DEPTH = worldConfig.layers.ground + 4;
const LAYER_SEPARATOR = '@';

type Chunk = { image: Phaser.GameObjects.Image; textureKey: string };
const layerKey = (stroke: EditorBiomeStroke, chunkKey: string) => `${stroke.pair}${LAYER_SEPARATOR}${chunkKey}`;

/** Rasterizes compact stroke data into pair-isolated texture chunks, never a world-sized canvas. */
export class BiomeTransitionRenderer {
  private chunks = new Map<string, Chunk>();
  private layout?: EditorLayout;
  private strokes: EditorBiomeStroke[] = [];
  private pending = new Set<string>();

  constructor(private scene: Phaser.Scene) {}

  sync(layout: EditorLayout, view: CollisionRect) {
    if (layout !== this.layout) this.setLayout(layout);
    let rendered = 0;
    for (const key of this.pending) {
      const coordinates = key.split(LAYER_SEPARATOR)[1];
      if (!transitionChunkInView(coordinates, view) || !this.renderChunk(key, this.strokes)) continue;
      this.pending.delete(key);
      if (++rendered === 2) break;
    }
  }

  private setLayout(layout: EditorLayout) {
    this.layout = layout;
    const strokes = editorBiomeStrokes(layout);
    let commonPrefix = 0;
    while (commonPrefix < strokes.length && commonPrefix < this.strokes.length
      && JSON.stringify(strokes[commonPrefix]) === JSON.stringify(this.strokes[commonPrefix])) commonPrefix += 1;
    const affectedKeys = new Set([
      ...this.strokes.slice(commonPrefix).flatMap(stroke => transitionStrokeChunkKeys(stroke).map(key => layerKey(stroke, key))),
      ...strokes.slice(commonPrefix).flatMap(stroke => transitionStrokeChunkKeys(stroke).map(key => layerKey(stroke, key))),
    ]);
    this.strokes = strokes;
    affectedKeys.forEach(key => { this.destroyChunk(key); this.pending.add(key); });
  }

  private renderChunk(key: string, strokes: readonly EditorBiomeStroke[]) {
    const [pairId, coordinates] = key.split(LAYER_SEPARATOR) as [EditorBiomePair, string];
    const [column, row] = coordinates.split(':').map(Number);
    const x = worldConfig.x + column * BIOME_TRANSITION_CHUNK_SIZE;
    const y = worldConfig.y + row * BIOME_TRANSITION_CHUNK_SIZE;
    const width = Math.min(BIOME_TRANSITION_CHUNK_SIZE, worldConfig.maxX - x);
    const height = Math.min(BIOME_TRANSITION_CHUNK_SIZE, worldConfig.maxY - y);
    if (width <= 0 || height <= 0) return true;
    const relevantStrokes = strokes.filter(stroke => stroke.pair === pairId && strokeIntersectsChunk(stroke, x, y));
    if (!relevantStrokes.length) return true;
    if (relevantStrokes.some(stroke => strokeTextureKeys(stroke).some(key => !this.scene.textures.exists(key)))) return false;
    const textureKey = `biome-transition-${pairId}-${column}-${row}`;
    const texture = this.scene.textures.createCanvas(textureKey, width, height);
    if (!texture) return;
    const context = texture.context;
    const mask = this.createCanvas(width, height); const maskContext = mask.getContext('2d');
    if (!maskContext) { this.scene.textures.remove(textureKey); return; }
    const [firstId, secondId] = biomeTransitionPair(pairId).materials;
    const sideMasks = new Map<BiomeTransitionMaterialId, HTMLCanvasElement>();
    relevantStrokes.forEach(stroke => {
      maskContext.clearRect(0, 0, width, height);
      this.drawMask(maskContext, stroke, x, y);
      if (stroke.tool === 'erase') {
        context.globalCompositeOperation = 'destination-out'; context.drawImage(mask, 0, 0);
        context.globalCompositeOperation = 'source-over'; return;
      }
      if (!stroke.blend) {
        this.compositeMaterial(context, mask, secondId, x, y, width, height);
        return;
      }
      this.compositeMaterial(context, mask, secondId, x, y, width, height, firstId, sideMasks);
      this.compositeMaterial(context, mask, firstId, x, y, width, height, secondId, sideMasks);
    });
    texture.refresh(); texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const image = this.scene.add.image(x, y, textureKey).setOrigin(0).setDepth(TRANSITION_DEPTH);
    this.chunks.set(key, { image, textureKey });
    return true;
  }

  private compositeMaterial(
    target: CanvasRenderingContext2D, brushMask: HTMLCanvasElement, materialId: BiomeTransitionMaterialId,
    chunkX: number, chunkY: number, width: number, height: number, baseSide?: BiomeTransitionMaterialId,
    sideMasks?: Map<BiomeTransitionMaterialId, HTMLCanvasElement>,
  ) {
    const material = biomeTransitionMaterials[materialId];
    const source = this.scene.textures.get(material.texture).getSourceImage() as CanvasImageSource;
    if (!source) return;
    const painted = this.createCanvas(width, height); const context = painted.getContext('2d');
    if (!context) return;
    this.drawWorldAlignedTexture(context, source, chunkX, chunkY, width, height, material.worldScale);
    context.globalCompositeOperation = 'destination-in'; context.drawImage(brushMask, 0, 0);
    if (baseSide) {
      let sideMask = sideMasks?.get(baseSide);
      if (!sideMask) { sideMask = this.createBiomeSideMask(baseSide, chunkX, chunkY, width, height); sideMasks?.set(baseSide, sideMask); }
      context.drawImage(sideMask, 0, 0);
    }
    context.globalCompositeOperation = 'source-over';
    target.globalCompositeOperation = 'source-over'; target.drawImage(painted, 0, 0);
  }

  private createBiomeSideMask(materialId: BiomeTransitionMaterialId, chunkX: number, chunkY: number, width: number, height: number) {
    const canvas = this.createCanvas(width, height); const context = canvas.getContext('2d')!;
    const pixels = context.createImageData(width, height); const biome = biomeTransitionMaterials[materialId].biome;
    for (let localY = 0; localY < height; localY += 1) for (let localX = 0; localX < width; localX += 1) {
      if (groundBiomeAt({ x: chunkX + localX + 0.5, y: chunkY + localY + 0.5 }) !== biome) continue;
      pixels.data[(localY * width + localX) * 4 + 3] = 255;
    }
    context.putImageData(pixels, 0, 0); return canvas;
  }

  private drawMask(context: CanvasRenderingContext2D, stroke: EditorBiomeStroke, chunkX: number, chunkY: number) {
    const radius = stroke.size / 2;
    const innerRadius = radius * Math.min(0.98, Math.max(0, 1 - stroke.softness));
    interpolateTransitionPoints(stroke.points, stroke.size).forEach(point => {
      const x = point.x - chunkX; const y = point.y - chunkY;
      const gradient = context.createRadialGradient(x, y, innerRadius, x, y, radius);
      gradient.addColorStop(0, `rgba(255,255,255,${stroke.intensity})`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient; context.fillRect(x - radius, y - radius, stroke.size, stroke.size);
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
    // Draw every tile before applying one mask. Repeated source-in draws caused Sprint 024 dead zones.
    for (let tileY = startY; tileY < height; tileY += textureHeight) for (let tileX = startX; tileX < width; tileX += textureWidth) {
      context.drawImage(source, tileX, tileY, textureWidth, textureHeight);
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
