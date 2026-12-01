import Phaser from 'phaser';
import {
  animalAnimationKey, animalTypesConfig, assetsConfig, vegetationTypesConfig, worldConfig, worldEditorAsset, worldEditorCatalog,
  type AnimalAnimationConfig, type AnimalTypeConfig, type CollisionRect, type EditorProceduralKey, type EditorSurfaceKey, type Point, type WorldEditorAssetId,
} from '../../config';
import { emitGameEvent } from '../events';
import { createVegetationRenderable, setVegetationRenderableVisible } from './VegetationRenderer';
import { BiomeTransitionRenderer } from './BiomeTransitionRenderer';
import { TerrainPaintRenderer } from './TerrainPaintRenderer';
import { clampTransitionPoint } from './biomeTransitions';
import { setAnimalDirection } from './animalDirection';
import { AnimalBehaviorSystem } from './AnimalBehaviorSystem';
import { defaultAnimalBehavior } from './animalBehavior';
import {
  editorAnimalData, editorObjectCollision, editorObjectInteraction, editorDraggedPosition, editorPlacementValid, editorRoads, editorTerrainStrokes,
  editorScreenToWorld, editorWaters, emptyEditorLayout, nextEditorEntityId, validateEditorLayout, WorldEditorHistory,
  isAnimalObject, type EditorAnimalBehavior, type EditorAnimalTool, type EditorCommand, type EditorLayout, type EditorMode, type EditorObject,
  type EditorRoad, type EditorRoadMaterial, type EditorTerrainMaterial, type EditorTerrainStroke, type EditorSelectionKind, type EditorWater, type EditorWaterKind,
} from './worldEditorModel';
import {
  editorWaterCollisions, roadStyle, selectedRoadAt, selectedWaterAt, smoothClosedPoints, smoothOpenPoints, visualBoundsVisible,
} from './worldEditorGeometry';

const LOCAL_KEY = 'portfolio-v2-world-editor-layout-v4';
const animatedObjectAnimationKey = (texture: string) => `world-editor-animated-${texture}`;
const ROAD_DEPTH = worldConfig.layers.ground + 8;
const WATER_DEPTH = worldConfig.layers.ground + 6;
const SURFACE_EDGE_DEPTH_OFFSET = -0.1;
const MATERIAL_CHUNK_SIZE = 1024;
const MATERIAL_CHUNK_BLEED = 2;
const MAX_UNIFIED_SURFACE_SIZE = 4096;
const MAX_UNIFIED_SURFACE_PIXELS = 8_388_608;

export function loadLocalLayout(): EditorLayout | null {
  try { return validateEditorLayout(JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null')); } catch { return null; }
}

function drawProcedural(graphics: Phaser.GameObjects.Graphics, key: EditorProceduralKey) {
  if (key === 'quarter-lamp') {
    graphics.fillStyle(0x263126, 0.22).fillEllipse(0, 4, 34, 12);
    graphics.fillStyle(0x5a4936, 1).fillRect(-4, -54, 8, 58);
    graphics.fillStyle(0xffcf68, 1).lineStyle(3, 0x513d2e, 1).fillCircle(0, -68, 10).strokeCircle(0, -68, 10);
    graphics.fillStyle(0x684c33, 1).fillTriangle(-10, -77, 10, -77, 0, -88);
    return;
  }
  if (key === 'quarter-bench') {
    graphics.fillStyle(0x263126, 0.2).fillEllipse(0, 5, 116, 22);
    graphics.fillStyle(0x765235, 1).lineStyle(3, 0x4b3829, 1).fillRoundedRect(-50, -22, 100, 14, 4).strokeRoundedRect(-50, -22, 100, 14, 4);
    graphics.fillStyle(0x93683f, 1).fillRoundedRect(-50, -5, 100, 13, 4);
    graphics.fillStyle(0x4b3829, 1).fillRect(-38, 7, 7, 12).fillRect(31, 7, 7, 12);
    return;
  }
  if (key === 'quarter-flowerbed') {
    graphics.fillStyle(0x557b43, 1).lineStyle(4, 0x7d6847, 0.9).fillEllipse(0, 0, 82, 29).strokeEllipse(0, 0, 82, 29);
    [[-24, -4], [-8, 3], [10, -5], [26, 4], [0, -9]].forEach(([x, y], index) => graphics.fillStyle(index % 2 ? 0xf4d18b : 0xe8a6a5, 1).fillCircle(x, y, 5));
    return;
  }
  if (key === 'quarter-rock') {
    graphics.fillStyle(0x858579, 1).lineStyle(3, 0x65675f, 1).fillRoundedRect(-27, -18, 54, 28, 11).strokeRoundedRect(-27, -18, 54, 28, 11);
    return;
  }
  if (key === 'desert-rocks') {
    graphics.fillStyle(0xb8783d, 1).lineStyle(3, 0x81502e, 0.7).fillEllipse(-22, -20, 54, 38).strokeEllipse(-22, -20, 54, 38);
    graphics.fillStyle(0xd09a55, 1).fillEllipse(24, -15, 68, 45).strokeEllipse(24, -15, 68, 45);
    return;
  }
  graphics.lineStyle(5, 0x8a672e, 0.9);
  for (let offset = -4; offset <= 4; offset += 2) graphics.lineBetween(0, 0, offset * 5, -(38 - Math.abs(offset) * 3));
}

type EditorVisual = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics | Phaser.GameObjects.TileSprite;
type ObjectDrag = { kind: 'object'; id: string; origin: EditorObject; offset: Point };
type PointDrag = { kind: 'point'; featureKind: 'road' | 'water' | 'territory'; id: string; index: number; origin: Point };
type EditorDrag = ObjectDrag | PointDrag;

export class WorldEditorController {
  private active = false;
  private mode: EditorMode = 'select';
  private assetId: WorldEditorAssetId = worldEditorCatalog[0].id;
  private selectedId: string | null = null;
  private selectedKind: EditorSelectionKind | null = null;
  private selectedPointIndex: number | null = null;
  private selectedValid = true;
  private roadMaterial: EditorRoadMaterial = 'dirt';
  private roadWidth = 82;
  private waterKind: EditorWaterKind = 'river';
  private waterWidth = 120;
  private terrainMaterial: EditorTerrainMaterial = 'grass';
  private animalTool: EditorAnimalTool = 'select';
  private brushSize = 240;
  private brushSoftness = 0.7;
  private brushIntensity = 0.35;
  private brushEraser = false;
  private transitionStroke: Point[] = [];
  private drawingPoints: Point[] = [];
  private history: WorldEditorHistory;
  private transitionRenderer: BiomeTransitionRenderer;
  private terrainPaintRenderer: TerrainPaintRenderer;
  private animalBehaviorSystem: AnimalBehaviorSystem;
  private visuals = new Map<string, EditorVisual>();
  private roadGraphics = new Map<string, Phaser.GameObjects.Graphics>();
  private waterGraphics = new Map<string, Phaser.GameObjects.Graphics>();
  private surfaceContainers = new Map<string, Phaser.GameObjects.Container>();
  private surfaceTextureKeys = new Set<string>();
  private animatedVisualIds = new Set<string>();
  private preview?: EditorVisual;
  private selection?: Phaser.GameObjects.Arc;
  private controlHandles: Phaser.GameObjects.Arc[] = [];
  private draftGraphics?: Phaser.GameObjects.Graphics;
  private territoryGraphics?: Phaser.GameObjects.Graphics;
  private transitionCursor?: Phaser.GameObjects.Arc;
  private dragging?: EditorDrag;
  private colliderGroup: Phaser.Physics.Arcade.StaticGroup;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd: Record<string, Phaser.Input.Keyboard.Key>;
  private lastCullAt = -Infinity;
  private catalogReady = false;
  private catalogLoading = false;
  private pendingActive = false;

  constructor(
    private scene: Phaser.Scene,
    layout: EditorLayout,
    private baseObstacles: readonly CollisionRect[],
    private onObstaclesChanged: (obstacles: CollisionRect[]) => void,
    private onActiveChanged: (active: boolean) => void,
    private onLayoutChanged: (layout: EditorLayout) => void = () => undefined,
    private getPlayerPosition: () => Point = () => worldConfig.spawn,
  ) {
    this.history = new WorldEditorHistory(layout);
    this.transitionRenderer = new BiomeTransitionRenderer(scene);
    this.terrainPaintRenderer = new TerrainPaintRenderer(scene);
    this.animalBehaviorSystem = new AnimalBehaviorSystem(scene);
    this.colliderGroup = scene.physics.add.staticGroup();
    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.wasd = scene.input.keyboard!.addKeys('W,A,S,D') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  create() {
    this.ensureSharedAnimations();
    this.renderAll();
    this.rebuildCollisions();
    this.onLayoutChanged(this.history.layout);
    if (import.meta.env.DEV) {
      this.scene.game.events.on('editor-active', this.setActive, this);
      this.scene.game.events.on('editor-command', this.command, this);
      this.scene.input.on('pointermove', this.pointerMove, this);
      this.scene.input.on('pointerdown', this.pointerDown, this);
      this.scene.input.on('pointerup', this.pointerUp, this);
      this.scene.input.on('wheel', this.wheel, this);
    }
    this.renderTerritories(); this.emitState();
    return this;
  }

  get colliders() { return this.colliderGroup; }
  get objectObstacles() { return this.history.layout.objects.filter(object => !isAnimalObject(object)).map(editorObjectCollision).filter((rect): rect is CollisionRect => Boolean(rect)); }
  get waterObstacles() { return editorWaterCollisions(editorWaters(this.history.layout)); }
  get obstacles() { return [...this.objectObstacles, ...this.waterObstacles]; }
  get interactions() { return this.history.layout.objects.map(editorObjectInteraction).filter((interaction): interaction is NonNullable<typeof interaction> => Boolean(interaction)); }

  update(delta: number) {
    this.updateCulling();
    this.animalBehaviorSystem.update(delta, this.getPlayerPosition(), this.active);
    if (!this.active) return;
    const camera = this.scene.cameras.main;
    const speed = 0.62 * delta / camera.zoom;
    const x = Number(this.cursors.right.isDown || this.wasd.D.isDown) - Number(this.cursors.left.isDown || this.wasd.A.isDown);
    const y = Number(this.cursors.down.isDown || this.wasd.S.isDown) - Number(this.cursors.up.isDown || this.wasd.W.isDown);
    camera.scrollX = Phaser.Math.Clamp(camera.scrollX + x * speed, worldConfig.x, worldConfig.maxX - camera.width / camera.zoom);
    camera.scrollY = Phaser.Math.Clamp(camera.scrollY + y * speed, worldConfig.y, worldConfig.maxY - camera.height / camera.zoom);
  }

  private setActive(active: boolean) {
    this.pendingActive = Boolean(active);
    if (active && !this.catalogReady) {
      if (this.catalogLoading) return;
      const queued = preloadWorldEditorAssets(this.scene);
      if (queued > 0) {
        this.catalogLoading = true;
        emitGameEvent('ui:editor-loading', true);
        let failed = false;
        const onError = (file: Phaser.Loader.File) => {
          failed = true;
          console.warn(`[editor] Не удалось загрузить ресурс: ${file.key}`);
        };
        this.scene.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
        this.scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
          this.scene.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
          this.catalogLoading = false; this.catalogReady = !failed; this.ensureSharedAnimations();
          emitGameEvent('ui:editor-loading', false);
          this.applyActive(this.pendingActive);
        });
        this.scene.load.start();
        return;
      }
      this.catalogReady = true;
    }
    this.applyActive(active);
  }

  private applyActive(active: boolean) {
    this.active = Boolean(active);
    this.renderAll();
    if (!this.active) {
      this.destroyPreview(); this.destroyTransitionCursor(); this.transitionStroke = []; this.destroySelection(); this.cancelDrawing();
      if (this.dragging) this.renderAll();
      this.dragging = undefined;
    }
    this.onActiveChanged(this.active);
    this.renderTerritories(); this.emitState();
  }

  private command(command: EditorCommand) {
    if (!this.active) return;
    if (command.type === 'mode') {
      this.mode = command.mode; this.destroyPreview(); this.destroyTransitionCursor(); this.transitionStroke = []; this.cancelDrawing(); this.clearSelection();
    } else if (command.type === 'asset') {
      this.assetId = command.assetId;
      if (worldEditorAsset(command.assetId)?.source.kind === 'animal') { this.mode = 'animals'; this.animalTool = 'place'; }
      else this.mode = 'place';
      this.destroyPreview(); this.cancelDrawing();
    } else if (command.type === 'animal-tool') {
      this.animalTool = command.tool; this.destroyPreview(); this.cancelDrawing(); this.clearSelection();
    } else if (command.type === 'animal-behavior-patch') {
      this.patchSelectedAnimalBehavior(command.patch);
    } else if (command.type === 'animal-territory-toggle') {
      this.toggleSelectedAnimalTerritory(command.territoryId);
    } else if (command.type === 'animal-group') {
      this.assignSelectedAnimalGroup(command.groupId);
    } else if (command.type === 'territory-select') {
      this.select('territory', command.id); this.animalTool = 'select';
    } else if (command.type === 'territory-patch') {
      this.patchTerritory(command.id, command.patch);
    } else if (command.type === 'territory-delete') {
      this.deleteTerritory(command.id);
    } else if (command.type === 'group-create') {
      this.createGroup();
    } else if (command.type === 'group-select') {
      this.select('group', command.id); this.animalTool = 'select';
    } else if (command.type === 'group-patch') {
      this.patchGroup(command.id, command.patch);
    } else if (command.type === 'group-delete') {
      this.deleteGroup(command.id);
    } else if (command.type === 'group-member-toggle') {
      this.toggleGroupMember(command.id, command.animalId);
    } else if (command.type === 'group-territory-toggle') {
      this.toggleGroupTerritory(command.id, command.territoryId);
    } else if (command.type === 'road-material') {
      this.roadMaterial = command.material;
      if (this.selectedKind === 'road' && this.selectedId) this.patchRoad({ material: command.material });
    } else if (command.type === 'water-kind') {
      this.waterKind = command.kind; this.cancelDrawing();
    } else if (command.type === 'terrain-material') {
      this.terrainMaterial = command.material;
    } else if (command.type === 'brush-size') {
      this.brushSize = Phaser.Math.Clamp(command.value, 32, 1024); this.updateTransitionCursorSize();
    } else if (command.type === 'brush-softness') {
      this.brushSoftness = Phaser.Math.Clamp(command.value, 0, 1);
    } else if (command.type === 'brush-intensity') {
      this.brushIntensity = Phaser.Math.Clamp(command.value, 0.01, 1);
    } else if (command.type === 'brush-eraser') {
      this.brushEraser = command.enabled; this.updateTransitionCursorStyle();
    } else if (command.type === 'road-width') {
      this.roadWidth = Phaser.Math.Clamp(command.width, 16, 512);
      if (this.selectedKind === 'road' && this.selectedId) this.patchRoad({ width: this.roadWidth });
    } else if (command.type === 'water-width') {
      this.waterWidth = Phaser.Math.Clamp(command.width, 24, 768);
      if (this.selectedKind === 'water' && this.selectedId) this.patchWater({ width: this.waterWidth });
    } else if (command.type === 'undo') {
      this.history.undo(); this.clearSelection(); this.afterCommit();
    } else if (command.type === 'redo') {
      this.history.redo(); this.clearSelection(); this.afterCommit();
    } else if (command.type === 'clear') {
      const layout = this.history.layout; const data = editorAnimalData(layout);
      this.commitLayout({ ...layout, objects: [], ...(layout.animalData ? { animalData: { territories: data.territories, groups: data.groups.map(group => ({ ...group, animalIds: [] })), behaviors: [] } } : {}) }); this.clearSelection();
    } else if (command.type === 'clear-world') {
      const layout = this.history.layout;
      const data = editorAnimalData(layout);
      this.history.commit({ ...emptyEditorLayout(), ...(layout.biomeTransitions ? { biomeTransitions: layout.biomeTransitions } : {}), ...(layout.terrainPaint ? { terrainPaint: layout.terrainPaint } : {}), ...(layout.animalData ? { animalData: { territories: data.territories, groups: data.groups.map(group => ({ ...group, animalIds: [] })), behaviors: [] } } : {}) });
      this.clearSelection(); this.afterCommit();
    } else if (command.type === 'clear-terrain-paint') {
      this.commitLayout({ ...this.history.layout, terrainPaint: { strokes: [] } });
    } else if (command.type === 'import') {
      this.history.replace(command.layout); this.clearSelection(); this.cancelDrawing(); this.afterCommit();
    } else if (command.type === 'draw-cancel') {
      this.cancelDrawing();
    } else if (command.type === 'draw-finish') {
      this.finishDrawing();
    } else if (command.type === 'delete') {
      this.deleteSelected();
    } else if (command.type === 'duplicate') {
      this.duplicateSelectedObject();
    } else if (command.type === 'patch') {
      this.patchSelectedObject(command.patch);
    } else if (command.type === 'point-add') {
      this.addSelectedPoint();
    } else if (command.type === 'point-delete') {
      this.deleteSelectedPoint();
    }
    this.renderTerritories(); this.emitState();
  }

  private pointerMove(pointer: Phaser.Input.Pointer) {
    if (!this.active) return;
    const point = clampTransitionPoint(editorScreenToWorld(pointer, this.scene.cameras.main));
    if (this.mode === 'transitions') {
      this.showTransitionCursor(point);
      if (this.transitionStroke.length) {
        const previous = this.transitionStroke[this.transitionStroke.length - 1];
        if (Phaser.Math.Distance.Between(previous.x, previous.y, point.x, point.y) >= Math.max(4, this.brushSize * 0.08)) this.transitionStroke.push(point);
      }
      return;
    }
    if (this.dragging?.kind === 'object') {
      const position = editorDraggedPosition(point, this.dragging.offset);
      const object = { ...this.dragging.origin, ...position };
      this.selectedValid = this.validObject(object, object.id);
      this.updateVisual(this.visuals.get(object.id), object, this.selectedValid ? 0xffffff : 0xff6b6b, 0.72);
      this.updateObjectSelection(object);
      return;
    }
    if (this.dragging?.kind === 'point') {
      this.previewDraggedPoint(point);
      return;
    }
    if (this.mode === 'place' || (this.mode === 'animals' && this.animalTool === 'place')) {
      const object = this.newObject('preview', point);
      this.selectedValid = this.validObject(object);
      if (!this.preview) this.preview = this.createVisual(object);
      this.updateVisual(this.preview, object, this.selectedValid ? 0x9fffa9 : 0xff6b6b, 0.62);
      return;
    }
    if ((this.mode === 'roads' || this.mode === 'water' || (this.mode === 'animals' && this.animalTool === 'territory-polygon')) && this.drawingPoints.length) this.drawDraft(point);
  }

  private pointerDown(pointer: Phaser.Input.Pointer) {
    if (!this.active || pointer.event.target !== this.scene.game.canvas || pointer.button !== 0) return;
    const point = clampTransitionPoint(editorScreenToWorld(pointer, this.scene.cameras.main));
    if (this.mode === 'transitions') {
      this.transitionStroke = [point]; this.showTransitionCursor(point); this.emitState(); return;
    }
    if (this.mode === 'place' || (this.mode === 'animals' && this.animalTool === 'place')) {
      const object = this.newObject(nextEditorEntityId(this.history.layout, 'object'), point);
      if (this.validObject(object)) {
        this.commitLayout({ ...this.history.layout, objects: [...this.history.layout.objects, object] });
        this.select('object', object.id);
      } else this.selectedValid = false;
      this.emitState();
      return;
    }
    if (this.mode === 'animals' && this.animalTool === 'territory-circle') {
      const layout = this.history.layout; const data = editorAnimalData(layout);
      const id = nextEditorEntityId(layout, 'territory');
      this.commitLayout({ ...layout, animalData: { ...data, territories: [...data.territories, { id, name: `Territory ${data.territories.length + 1}`, shape: 'circle', center: point, radius: 320 }] } });
      this.select('territory', id); this.animalTool = 'select'; this.emitState(); return;
    }
    if (this.mode === 'animals' && this.animalTool === 'territory-polygon') {
      this.drawingPoints.push(point); this.drawDraft(); this.emitState(); return;
    }
    if (this.mode === 'roads' || this.mode === 'water') {
      this.drawingPoints.push(point); this.drawDraft(); this.emitState(); return;
    }
    const handle = this.findControlPoint(point);
    if (handle) {
      this.select(handle.kind, handle.id, handle.index);
      this.dragging = { kind: 'point', featureKind: handle.kind, id: handle.id, index: handle.index, origin: { ...handle.point } };
      this.emitState(); return;
    }
    const selected = this.findObject(point, this.mode === 'animals');
    if (selected) {
      this.select('object', selected.id);
      this.dragging = { kind: 'object', id: selected.id, origin: selected, offset: { x: selected.x - point.x, y: selected.y - point.y } };
      this.updateObjectSelection(selected); this.emitState(); return;
    }
    if (this.mode === 'animals') {
      const territory = [...editorAnimalData(this.history.layout).territories].reverse().find(candidate => candidate.shape === 'circle'
        ? Phaser.Math.Distance.Between(point.x, point.y, candidate.center.x, candidate.center.y) <= candidate.radius
        : Phaser.Geom.Polygon.Contains(new Phaser.Geom.Polygon(candidate.points), point.x, point.y));
      if (territory) { this.select('territory', territory.id); this.emitState(); return; }
    }
    const road = selectedRoadAt(point, editorRoads(this.history.layout));
    if (road) { this.select('road', road.id); this.renderControlHandles(road.points); this.emitState(); return; }
    const water = selectedWaterAt(point, editorWaters(this.history.layout));
    if (water) { this.select('water', water.id); this.renderControlHandles(water.points); this.emitState(); return; }
    this.clearSelection(); this.emitState();
  }

  private pointerUp(pointer: Phaser.Input.Pointer) {
    if (!this.active) return;
    const point = clampTransitionPoint(editorScreenToWorld(pointer, this.scene.cameras.main));
    if (this.mode === 'transitions' && this.transitionStroke.length) {
      const previous = this.transitionStroke[this.transitionStroke.length - 1];
      if (previous.x !== point.x || previous.y !== point.y) this.transitionStroke.push(point);
      const stroke: EditorTerrainStroke = {
        material: this.terrainMaterial, tool: this.brushEraser ? 'erase' : 'paint', size: this.brushSize,
        softness: this.brushSoftness, intensity: this.brushIntensity, points: this.transitionStroke,
      };
      this.transitionStroke = [];
      const layout = this.history.layout;
      this.commitLayout({ ...layout, terrainPaint: { strokes: [...editorTerrainStrokes(layout), stroke] } });
      return;
    }
    if (!this.dragging) return;
    const drag = this.dragging; this.dragging = undefined;
    if (drag.kind === 'object') {
      const next = { ...drag.origin, ...editorDraggedPosition(point, drag.offset) };
      const valid = this.validObject(next, next.id);
      if (valid) this.commitLayout({ ...this.history.layout, objects: this.history.layout.objects.map(object => object.id === next.id ? next : object) });
      else this.renderAll();
      this.selectedValid = valid;
    } else this.commitDraggedPoint(drag, point);
    this.emitState();
  }

  private wheel(_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) {
    if (!this.active) return;
    const camera = this.scene.cameras.main;
    camera.setZoom(Phaser.Math.Clamp(camera.zoom - Math.sign(dy) * 0.08, 0.45, 1.25));
  }

  private finishDrawing() {
    const minimum = (this.mode === 'water' && this.waterKind === 'lake') || (this.mode === 'animals' && this.animalTool === 'territory-polygon') ? 3 : 2;
    if (this.drawingPoints.length < minimum) return;
    const layout = this.history.layout;
    if (this.mode === 'roads') {
      const road: EditorRoad = { id: nextEditorEntityId(layout, 'road'), material: this.roadMaterial, width: this.roadWidth, points: [...this.drawingPoints] };
      this.commitLayout({ ...layout, roads: [...editorRoads(layout), road] }); this.select('road', road.id);
    } else if (this.mode === 'water') {
      const water: EditorWater = { id: nextEditorEntityId(layout, 'water'), kind: this.waterKind, width: this.waterWidth, points: [...this.drawingPoints] };
      this.commitLayout({ ...layout, waters: [...editorWaters(layout), water] }); this.select('water', water.id);
    } else if (this.mode === 'animals') {
      const data = editorAnimalData(layout); const id = nextEditorEntityId(layout, 'territory');
      this.commitLayout({ ...layout, animalData: { ...data, territories: [...data.territories, { id, name: `Territory ${data.territories.length + 1}`, shape: 'polygon', points: [...this.drawingPoints] }] } });
      this.select('territory', id); this.animalTool = 'select';
    }
    this.cancelDrawing();
  }

  private cancelDrawing() { this.drawingPoints = []; this.draftGraphics?.destroy(); this.draftGraphics = undefined; }
  private drawDraft(pointer?: Point) {
    this.draftGraphics ??= this.scene.add.graphics().setDepth(19_100);
    const points = pointer ? [...this.drawingPoints, pointer] : this.drawingPoints;
    this.draftGraphics.clear();
    if (this.mode === 'roads') this.drawRoad(this.draftGraphics, { id: 'draft', material: this.roadMaterial, width: this.roadWidth, points }, true);
    else if (this.mode === 'water') this.drawWater(this.draftGraphics, { id: 'draft', kind: this.waterKind, width: this.waterWidth, points }, true);
    else if (points.length > 1) this.draftGraphics.lineStyle(3, 0x9fffc7, 0.9).strokePoints(points, false, false);
    points.forEach(point => this.draftGraphics!.fillStyle(0xdfffea, 1).fillCircle(point.x, point.y, 7));
  }

  private findObject(point: Point, animalOnly = false) {
    return [...this.history.layout.objects].reverse().find(object => {
      if (animalOnly && !isAnimalObject(object)) return false;
      const visual = this.visuals.get(object.id);
      const inside = visual instanceof Phaser.GameObjects.Image || visual instanceof Phaser.GameObjects.Sprite || visual instanceof Phaser.GameObjects.TileSprite
        ? Phaser.Geom.Rectangle.Contains(visual.getBounds(), point.x, point.y) : false;
      const asset = worldEditorAsset(object.assetId)!;
      return inside || Phaser.Math.Distance.Between(point.x, point.y, object.x, object.y) <= asset.hitRadius * object.scale;
    });
  }

  private findControlPoint(point: Point) {
    if (!this.selectedId || !this.selectedKind || this.selectedKind === 'object' || this.selectedKind === 'group') return null;
    const feature: { id: string; points: Point[] } | undefined = this.selectedKind === 'road'
      ? editorRoads(this.history.layout).find(item => item.id === this.selectedId)
      : this.selectedKind === 'water' ? editorWaters(this.history.layout).find(item => item.id === this.selectedId)
        : editorAnimalData(this.history.layout).territories.find(item => item.id === this.selectedId && item.shape === 'polygon') as { id: string; points: Point[] } | undefined;
    if (!feature) return null;
    const index = feature.points.findIndex(candidate => Phaser.Math.Distance.Between(point.x, point.y, candidate.x, candidate.y) <= 18 / this.scene.cameras.main.zoom);
    return index >= 0 ? { kind: this.selectedKind, id: feature.id, index, point: feature.points[index] } : null;
  }

  private previewDraggedPoint(point: Point) {
    const drag = this.dragging;
    if (!drag || drag.kind !== 'point') return;
    const feature: { id: string; points: Point[] } | undefined = drag.featureKind === 'road'
      ? editorRoads(this.history.layout).find(item => item.id === drag.id)
      : drag.featureKind === 'water' ? editorWaters(this.history.layout).find(item => item.id === drag.id)
        : editorAnimalData(this.history.layout).territories.find(item => item.id === drag.id && item.shape === 'polygon') as { id: string; points: Point[] } | undefined;
    const graphics = drag.featureKind === 'road' ? this.roadGraphics.get(drag.id) : drag.featureKind === 'water' ? this.waterGraphics.get(drag.id) : this.territoryGraphics;
    if (!feature || !graphics) return;
    this.surfaceContainers.get(drag.id)?.setVisible(false);
    const preview = { ...feature, points: feature.points.map((candidate, index) => index === drag.index ? point : candidate) };
    if (drag.featureKind === 'road') this.drawRoad(graphics, preview as EditorRoad, true);
    else if (drag.featureKind === 'water') this.drawWater(graphics, preview as EditorWater, true);
    else this.renderTerritories(preview as { id: string; points: Point[] });
    this.renderControlHandles(preview.points, drag.index);
  }

  private commitDraggedPoint(drag: PointDrag, point: Point) {
    const layout = this.history.layout;
    if (drag.featureKind === 'road') {
      this.commitLayout({ ...layout, roads: editorRoads(layout).map(road => road.id === drag.id ? { ...road, points: road.points.map((candidate, index) => index === drag.index ? point : candidate) } : road) });
    } else if (drag.featureKind === 'water') {
      this.commitLayout({ ...layout, waters: editorWaters(layout).map(water => water.id === drag.id ? { ...water, points: water.points.map((candidate, index) => index === drag.index ? point : candidate) } : water) });
    } else {
      const data = editorAnimalData(layout);
      this.commitLayout({ ...layout, animalData: { ...data, territories: data.territories.map(territory => territory.id === drag.id && territory.shape === 'polygon' ? { ...territory, points: territory.points.map((candidate, index) => index === drag.index ? point : candidate) } : territory) } });
    }
    this.selectedPointIndex = drag.index;
  }

  private addSelectedPoint() {
    if (!this.selectedId || !this.selectedKind || this.selectedKind === 'object' || this.selectedKind === 'group') return;
    const layout = this.history.layout; const index = this.selectedPointIndex ?? 0;
    const add = <T extends { points: Point[] }>(feature: T): T => {
      const nextIndex = (index + 1) % feature.points.length;
      const a = feature.points[index]; const b = feature.points[nextIndex];
      const points = [...feature.points]; points.splice(index + 1, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      return { ...feature, points };
    };
    if (this.selectedKind === 'road') this.commitLayout({ ...layout, roads: editorRoads(layout).map(road => road.id === this.selectedId ? add(road) : road) });
    else if (this.selectedKind === 'water') this.commitLayout({ ...layout, waters: editorWaters(layout).map(water => water.id === this.selectedId ? add(water) : water) });
    else {
      const data = editorAnimalData(layout);
      this.commitLayout({ ...layout, animalData: { ...data, territories: data.territories.map(territory => territory.id === this.selectedId && territory.shape === 'polygon' ? add(territory) : territory) } });
    }
    this.selectedPointIndex = index + 1;
  }

  private deleteSelectedPoint() {
    if (!this.selectedId || !this.selectedKind || this.selectedKind === 'object' || this.selectedKind === 'group' || this.selectedPointIndex === null) return;
    const layout = this.history.layout; const index = this.selectedPointIndex;
    if (this.selectedKind === 'road') {
      const road = editorRoads(layout).find(item => item.id === this.selectedId); if (!road || road.points.length <= 2) return;
      this.commitLayout({ ...layout, roads: editorRoads(layout).map(item => item.id === road.id ? { ...item, points: item.points.filter((_, pointIndex) => pointIndex !== index) } : item) });
    } else if (this.selectedKind === 'water') {
      const water = editorWaters(layout).find(item => item.id === this.selectedId); const minimum = water?.kind === 'lake' ? 3 : 2;
      if (!water || water.points.length <= minimum) return;
      this.commitLayout({ ...layout, waters: editorWaters(layout).map(item => item.id === water.id ? { ...item, points: item.points.filter((_, pointIndex) => pointIndex !== index) } : item) });
    } else {
      const data = editorAnimalData(layout); const territory = data.territories.find(item => item.id === this.selectedId);
      if (!territory || territory.shape !== 'polygon' || territory.points.length <= 3) return;
      this.commitLayout({ ...layout, animalData: { ...data, territories: data.territories.map(item => item.id === territory.id && item.shape === 'polygon' ? { ...item, points: item.points.filter((_, pointIndex) => pointIndex !== index) } : item) } });
    }
    this.selectedPointIndex = null;
  }

  private patchRoad(patch: Partial<Pick<EditorRoad, 'material' | 'width'>>) {
    if (!this.selectedId) return; const layout = this.history.layout;
    this.commitLayout({ ...layout, roads: editorRoads(layout).map(road => road.id === this.selectedId ? { ...road, ...patch } : road) });
  }
  private patchWater(patch: Partial<Pick<EditorWater, 'width'>>) {
    if (!this.selectedId) return; const layout = this.history.layout;
    this.commitLayout({ ...layout, waters: editorWaters(layout).map(water => water.id === this.selectedId ? { ...water, ...patch } : water) });
  }

  private deleteSelected() {
    if (!this.selectedId || !this.selectedKind) return;
    const layout = this.history.layout;
    if (this.selectedKind === 'object') {
      const data = editorAnimalData(layout); const removed = layout.objects.find(object => object.id === this.selectedId);
      this.commitLayout({
        ...layout, objects: layout.objects.filter(object => object.id !== this.selectedId),
        ...(removed && isAnimalObject(removed) && layout.animalData ? { animalData: { ...data, behaviors: data.behaviors.filter(behavior => behavior.animalId !== removed.id), groups: data.groups.map(group => ({ ...group, animalIds: group.animalIds.filter(id => id !== removed.id) })) } } : {}),
      });
    }
    if (this.selectedKind === 'road') this.commitLayout({ ...layout, roads: editorRoads(layout).filter(road => road.id !== this.selectedId) });
    if (this.selectedKind === 'water') this.commitLayout({ ...layout, waters: editorWaters(layout).filter(water => water.id !== this.selectedId) });
    if (this.selectedKind === 'territory') this.deleteTerritory(this.selectedId);
    if (this.selectedKind === 'group') this.deleteGroup(this.selectedId);
    this.clearSelection();
  }

  private duplicateSelectedObject() {
    if (this.selectedKind !== 'object' || !this.selectedId) return;
    const layout = this.history.layout; const source = layout.objects.find(object => object.id === this.selectedId);
    if (!source) return;
    const footprint = editorObjectCollision(source);
    const clone = { ...source, id: nextEditorEntityId(layout, 'object'), x: source.x + Math.max(36, (footprint?.width ?? 0) + 36), y: source.y + Math.max(36, (footprint?.height ?? 0) + 36) };
    if (this.validObject(clone)) {
      const data = editorAnimalData(layout); const behavior = data.behaviors.find(item => item.animalId === source.id);
      this.commitLayout({ ...layout, objects: [...layout.objects, clone], ...(behavior && layout.animalData ? { animalData: { ...data, behaviors: [...data.behaviors, { ...behavior, animalId: clone.id, name: behavior.name ? `${behavior.name} copy` : undefined }] } } : {}) });
      this.select('object', clone.id);
    }
  }

  private selectedAnimal() {
    if (this.selectedKind !== 'object' || !this.selectedId) return null;
    const object = this.history.layout.objects.find(candidate => candidate.id === this.selectedId);
    return object && isAnimalObject(object) ? object : null;
  }

  private patchSelectedAnimalBehavior(patch: Partial<Omit<EditorAnimalBehavior, 'animalId'>>) {
    const animal = this.selectedAnimal(); if (!animal) return;
    const layout = this.history.layout; const data = editorAnimalData(layout);
    const current = data.behaviors.find(behavior => behavior.animalId === animal.id) ?? defaultAnimalBehavior(animal);
    const next = { ...current, ...patch };
    next.walkSpeed = Phaser.Math.Clamp(next.walkSpeed, 20, 600); next.runSpeed = Phaser.Math.Clamp(next.runSpeed, next.walkSpeed, 900);
    next.detectionRadius = Phaser.Math.Clamp(next.detectionRadius, 64, 1600);
    next.fearfulness = Phaser.Math.Clamp(next.fearfulness, 0, 100); next.curiosity = Phaser.Math.Clamp(next.curiosity, 0, 100); next.activity = Phaser.Math.Clamp(next.activity, 0, 100);
    this.commitLayout({ ...layout, animalData: { ...data, behaviors: [...data.behaviors.filter(behavior => behavior.animalId !== animal.id), next] } });
  }

  private toggleSelectedAnimalTerritory(territoryId: string) {
    const animal = this.selectedAnimal(); if (!animal) return;
    const layout = this.history.layout; const data = editorAnimalData(layout);
    if (!data.territories.some(territory => territory.id === territoryId)) return;
    const current = data.behaviors.find(behavior => behavior.animalId === animal.id) ?? defaultAnimalBehavior(animal);
    const territoryIds = current.territoryIds.includes(territoryId) ? current.territoryIds.filter(id => id !== territoryId) : [...current.territoryIds, territoryId];
    this.patchSelectedAnimalBehavior({ territoryIds });
  }

  private assignSelectedAnimalGroup(groupId?: string) {
    const animal = this.selectedAnimal(); if (!animal) return;
    const layout = this.history.layout; const data = editorAnimalData(layout);
    if (groupId && !data.groups.some(group => group.id === groupId)) return;
    const current = data.behaviors.find(behavior => behavior.animalId === animal.id) ?? defaultAnimalBehavior(animal);
    const behaviors = [...data.behaviors.filter(behavior => behavior.animalId !== animal.id), { ...current, groupId }];
    const groups = data.groups.map(group => ({ ...group, animalIds: group.id === groupId
      ? [...new Set([...group.animalIds, animal.id])] : group.animalIds.filter(id => id !== animal.id) }));
    this.commitLayout({ ...layout, animalData: { ...data, behaviors, groups } });
  }

  private patchTerritory(id: string, patch: { name?: string; radius?: number; center?: Point }) {
    const layout = this.history.layout; const data = editorAnimalData(layout);
    this.commitLayout({ ...layout, animalData: { ...data, territories: data.territories.map(territory => territory.id !== id ? territory : territory.shape === 'circle'
      ? { ...territory, ...(patch.name !== undefined ? { name: patch.name.slice(0, 80) } : {}), ...(patch.radius !== undefined ? { radius: Phaser.Math.Clamp(patch.radius, 64, 4096) } : {}), ...(patch.center ? { center: clampTransitionPoint(patch.center) } : {}) }
      : { ...territory, ...(patch.name !== undefined ? { name: patch.name.slice(0, 80) } : {}) }) } });
  }

  private deleteTerritory(id: string) {
    const layout = this.history.layout; const data = editorAnimalData(layout);
    this.commitLayout({ ...layout, animalData: {
      territories: data.territories.filter(territory => territory.id !== id),
      groups: data.groups.map(group => ({ ...group, territoryIds: group.territoryIds.filter(territoryId => territoryId !== id) })),
      behaviors: data.behaviors.map(behavior => ({ ...behavior, territoryIds: behavior.territoryIds.filter(territoryId => territoryId !== id) })),
    } });
    if (this.selectedId === id) this.clearSelection();
  }

  private createGroup() {
    const layout = this.history.layout; const data = editorAnimalData(layout); const id = nextEditorEntityId(layout, 'group');
    this.commitLayout({ ...layout, animalData: { ...data, groups: [...data.groups, { id, name: `Group ${data.groups.length + 1}`, animalIds: [], territoryIds: [] }] } });
    this.select('group', id);
  }

  private patchGroup(id: string, patch: { name?: string }) {
    const layout = this.history.layout; const data = editorAnimalData(layout);
    this.commitLayout({ ...layout, animalData: { ...data, groups: data.groups.map(group => group.id === id ? { ...group, ...(patch.name !== undefined ? { name: patch.name.slice(0, 80) } : {}) } : group) } });
  }

  private deleteGroup(id: string) {
    const layout = this.history.layout; const data = editorAnimalData(layout);
    this.commitLayout({ ...layout, animalData: { ...data, groups: data.groups.filter(group => group.id !== id), behaviors: data.behaviors.map(behavior => behavior.groupId === id ? { ...behavior, groupId: undefined } : behavior) } });
    if (this.selectedId === id) this.clearSelection();
  }

  private toggleGroupMember(id: string, animalId: string) {
    const layout = this.history.layout; const data = editorAnimalData(layout); const group = data.groups.find(candidate => candidate.id === id);
    const animal = layout.objects.find(object => object.id === animalId && isAnimalObject(object)); if (!group || !animal) return;
    const adding = !group.animalIds.includes(animalId);
    const groups = data.groups.map(candidate => ({ ...candidate, animalIds: candidate.id === id && adding
      ? [...candidate.animalIds, animalId] : candidate.animalIds.filter(memberId => memberId !== animalId) }));
    const current = data.behaviors.find(behavior => behavior.animalId === animalId) ?? defaultAnimalBehavior(animal);
    const behaviors = [...data.behaviors.filter(behavior => behavior.animalId !== animalId), { ...current, groupId: adding ? id : undefined }];
    this.commitLayout({ ...layout, animalData: { ...data, groups, behaviors } });
  }

  private toggleGroupTerritory(id: string, territoryId: string) {
    const layout = this.history.layout; const data = editorAnimalData(layout);
    if (!data.territories.some(territory => territory.id === territoryId)) return;
    this.commitLayout({ ...layout, animalData: { ...data, groups: data.groups.map(group => group.id !== id ? group : { ...group, territoryIds: group.territoryIds.includes(territoryId) ? group.territoryIds.filter(item => item !== territoryId) : [...group.territoryIds, territoryId] }) } });
  }

  private patchSelectedObject(patch: Partial<Pick<EditorObject, 'x' | 'y' | 'scale' | 'rotation' | 'width' | 'height'>>) {
    if (this.selectedKind !== 'object' || !this.selectedId) return;
    const layout = this.history.layout; const current = layout.objects.find(object => object.id === this.selectedId);
    if (!current) return;
    const asset = worldEditorAsset(current.assetId)!; const next = { ...current, ...patch };
    next.scale = Phaser.Math.Clamp(next.scale, 0.25, 3); if (!asset.allowRotation) next.rotation = 0;
    if (this.validObject(next, next.id)) this.commitLayout({ ...layout, objects: layout.objects.map(object => object.id === next.id ? next : object) });
    else this.selectedValid = false;
  }

  private validObject(object: EditorObject, excludeId?: string) {
    const layout = this.history.layout;
    const other = layout.objects.filter(item => item.id !== excludeId).map(editorObjectCollision).filter((rect): rect is CollisionRect => Boolean(rect));
    return editorPlacementValid(object, [...this.baseObstacles, ...editorWaterCollisions(editorWaters(layout)), ...other]);
  }
  private newObject(id: string, point: Point): EditorObject {
    const size = worldEditorAsset(this.assetId)?.defaultSize;
    return { id, assetId: this.assetId, x: point.x, y: point.y, scale: 1, rotation: 0, ...(size ?? {}) };
  }

  private commitLayout(layout: EditorLayout) { this.history.commit({ ...layout, roads: editorRoads(layout), waters: editorWaters(layout) }); this.afterCommit(); }
  private afterCommit() {
    this.selectedValid = true; this.renderAll(); this.rebuildCollisions(); this.onLayoutChanged(this.history.layout);
    if (import.meta.env.DEV) try { localStorage.setItem(LOCAL_KEY, JSON.stringify(this.history.layout)); } catch { /* optional */ }
    this.emitState();
  }

  private renderAll() {
    this.visuals.forEach(visual => visual.destroy()); this.visuals.clear(); this.animatedVisualIds.clear();
    this.roadGraphics.forEach(graphics => graphics.destroy()); this.roadGraphics.clear();
    this.waterGraphics.forEach(graphics => graphics.destroy()); this.waterGraphics.clear();
    this.surfaceContainers.forEach(container => container.destroy(true)); this.surfaceContainers.clear();
    this.surfaceTextureKeys.forEach(key => this.scene.textures.remove(key)); this.surfaceTextureKeys.clear();
    const layout = this.history.layout;
    editorWaters(layout).forEach(water => {
      const points = water.kind === 'lake' ? smoothClosedPoints(water.points) : smoothOpenPoints(water.points);
      this.surfaceContainers.set(water.id, this.createTexturedSurface(water.id, points, 'editor-material-water', water.kind === 'lake' ? 0 : water.width, water.kind === 'lake', WATER_DEPTH));
      const graphics = this.scene.add.graphics().setDepth(WATER_DEPTH + SURFACE_EDGE_DEPTH_OFFSET); this.drawWaterEdge(graphics, water); this.waterGraphics.set(water.id, graphics);
    });
    editorRoads(layout).forEach(road => {
      this.surfaceContainers.set(road.id, this.createTexturedSurface(road.id, smoothOpenPoints(road.points), `editor-material-${road.material}`, road.width, false, ROAD_DEPTH));
      const graphics = this.scene.add.graphics().setDepth(ROAD_DEPTH + SURFACE_EDGE_DEPTH_OFFSET); this.drawRoadEdge(graphics, road); this.roadGraphics.set(road.id, graphics);
    });
    layout.objects.forEach(object => this.visuals.set(object.id, this.createVisual(object)));
    this.animalBehaviorSystem.sync(layout, this.visuals, this.obstacles);
    this.transitionRenderer.sync(layout);
    this.terrainPaintRenderer.sync(layout);
    this.renderTerritories();
    this.refreshSelection();
  }

  private renderTerritories(override?: { id: string; points: Point[] }) {
    this.territoryGraphics?.destroy(); this.territoryGraphics = undefined;
    if (!this.active || this.mode !== 'animals') return;
    const graphics = this.scene.add.graphics().setDepth(19_050); this.territoryGraphics = graphics;
    editorAnimalData(this.history.layout).territories.forEach(territory => {
      const selected = territory.id === this.selectedId; const color = selected ? 0xffd36a : 0x9fffc7;
      graphics.lineStyle(selected ? 4 : 2, color, 0.85).fillStyle(color, selected ? 0.08 : 0.035);
      if (territory.shape === 'circle') { graphics.fillCircle(territory.center.x, territory.center.y, territory.radius).strokeCircle(territory.center.x, territory.center.y, territory.radius); }
      else {
        const points = override?.id === territory.id ? override.points : territory.points;
        graphics.fillPoints(points, true, true).strokePoints(points, true, true);
      }
    });
  }

  private drawRoad(graphics: Phaser.GameObjects.Graphics, road: EditorRoad, preview = false) {
    graphics.clear(); if (road.points.length < 2) return;
    const points = smoothOpenPoints(road.points); const style = roadStyle(road.material);
    graphics.lineStyle(road.width + 12, style.edge, preview ? 0.55 : 0.95).strokePoints(points, false, false);
    graphics.lineStyle(road.width, style.fill, preview ? 0.55 : 1).strokePoints(points, false, false);
    if (road.material === 'gravel') points.filter((_, index) => index % 5 === 0).forEach((point, index) => graphics.fillStyle(index % 2 ? 0xd8c9ae : 0x857866, 0.72).fillCircle(point.x, point.y, Math.max(2, road.width * 0.045)));
    if (road.material === 'pavers') points.filter((_, index) => index % 4 === 0).forEach(point => graphics.lineStyle(2, 0x564e45, 0.45).lineBetween(point.x - road.width * 0.28, point.y, point.x + road.width * 0.28, point.y));
  }
  private drawWater(graphics: Phaser.GameObjects.Graphics, water: EditorWater, preview = false) {
    graphics.clear(); const alpha = preview ? 0.58 : 1;
    if (water.kind === 'river') {
      if (water.points.length < 2) return; const points = smoothOpenPoints(water.points);
      graphics.lineStyle(water.width + 18, 0x6d8f78, 0.95 * alpha).strokePoints(points, false, false);
      graphics.lineStyle(water.width, 0x4f98a8, alpha).strokePoints(points, false, false);
      graphics.lineStyle(Math.max(3, water.width * 0.08), 0x9fd4d4, 0.35 * alpha).strokePoints(points, false, false);
      return;
    }
    if (water.points.length < 3) return; const points = smoothClosedPoints(water.points);
    graphics.fillStyle(0x4f98a8, alpha).lineStyle(14, 0x6d8f78, 0.95 * alpha);
    graphics.beginPath(); graphics.moveTo(points[0].x, points[0].y); points.slice(1).forEach(point => graphics.lineTo(point.x, point.y)); graphics.closePath(); graphics.fillPath(); graphics.strokePath();
  }

  private drawRoadEdge(graphics: Phaser.GameObjects.Graphics, road: EditorRoad) {
    const points = smoothOpenPoints(road.points); const style = roadStyle(road.material);
    graphics.lineStyle(road.width + 12, style.edge, 0.95).strokePoints(points, false, false);
  }

  private drawWaterEdge(graphics: Phaser.GameObjects.Graphics, water: EditorWater) {
    const points = water.kind === 'lake' ? smoothClosedPoints(water.points) : smoothOpenPoints(water.points);
    if (water.kind === 'river') graphics.lineStyle(water.width + 18, 0x6d8f78, 0.95).strokePoints(points, false, false);
    else {
      graphics.lineStyle(14, 0x6d8f78, 0.95).beginPath(); graphics.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach(point => graphics.lineTo(point.x, point.y)); graphics.closePath(); graphics.strokePath();
    }
  }

  private createTexturedSurface(id: string, points: readonly Point[], materialKey: string, width: number, closed: boolean, depth: number) {
    const container = this.scene.add.container(0, 0).setDepth(depth);
    if (points.length < (closed ? 3 : 2)) return container;
    const radius = closed ? 8 : width / 2 + 2;
    const bounds = {
      minX: Math.floor(Math.min(...points.map(point => point.x)) - radius),
      maxX: Math.ceil(Math.max(...points.map(point => point.x)) + radius),
      minY: Math.floor(Math.min(...points.map(point => point.y)) - radius),
      maxY: Math.ceil(Math.max(...points.map(point => point.y)) + radius),
    };
    const boundsWidth = bounds.maxX - bounds.minX; const boundsHeight = bounds.maxY - bounds.minY;
    const unified = boundsWidth <= MAX_UNIFIED_SURFACE_SIZE && boundsHeight <= MAX_UNIFIED_SURFACE_SIZE
      && boundsWidth * boundsHeight <= MAX_UNIFIED_SURFACE_PIXELS;
    const tiles: { x: number; y: number; width: number; height: number }[] = [];
    if (unified) tiles.push({ x: bounds.minX, y: bounds.minY, width: boundsWidth, height: boundsHeight });
    else {
      const minX = Math.floor(bounds.minX / MATERIAL_CHUNK_SIZE) * MATERIAL_CHUNK_SIZE;
      const maxX = Math.ceil(bounds.maxX / MATERIAL_CHUNK_SIZE) * MATERIAL_CHUNK_SIZE;
      const minY = Math.floor(bounds.minY / MATERIAL_CHUNK_SIZE) * MATERIAL_CHUNK_SIZE;
      const maxY = Math.ceil(bounds.maxY / MATERIAL_CHUNK_SIZE) * MATERIAL_CHUNK_SIZE;
      for (let chunkY = minY; chunkY < maxY; chunkY += MATERIAL_CHUNK_SIZE) for (let chunkX = minX; chunkX < maxX; chunkX += MATERIAL_CHUNK_SIZE) {
        const intersects = closed || points.slice(1).some((point, index) => {
          const before = points[index];
          return Math.max(before.x, point.x) + radius >= chunkX && Math.min(before.x, point.x) - radius <= chunkX + MATERIAL_CHUNK_SIZE
            && Math.max(before.y, point.y) + radius >= chunkY && Math.min(before.y, point.y) - radius <= chunkY + MATERIAL_CHUNK_SIZE;
        });
        if (intersects) tiles.push({ x: chunkX, y: chunkY, width: MATERIAL_CHUNK_SIZE, height: MATERIAL_CHUNK_SIZE });
      }
    }
    const source = this.scene.textures.get(materialKey).getSourceImage() as CanvasImageSource;
    tiles.forEach(tile => {
      const textureKey = `editor-surface-${id}-${tile.x}-${tile.y}`;
      const canvasWidth = tile.width + MATERIAL_CHUNK_BLEED * 2; const canvasHeight = tile.height + MATERIAL_CHUNK_BLEED * 2;
      const texture = this.scene.textures.createCanvas(textureKey, canvasWidth, canvasHeight);
      if (!texture) return;
      const originX = tile.x - MATERIAL_CHUNK_BLEED; const originY = tile.y - MATERIAL_CHUNK_BLEED;
      const context = texture.getContext(); const pattern = context.createPattern(source, 'repeat');
      pattern?.setTransform(new DOMMatrix().translate(-originX, -originY));
      context.clearRect(0, 0, canvasWidth, canvasHeight); context.beginPath();
      context.moveTo(points[0].x - originX, points[0].y - originY);
      points.slice(1).forEach(point => context.lineTo(point.x - originX, point.y - originY));
      if (closed) { context.closePath(); context.fillStyle = pattern ?? '#4f98a8'; context.fill(); }
      else { context.strokeStyle = pattern ?? '#8b6845'; context.lineWidth = width; context.lineCap = 'round'; context.lineJoin = 'round'; context.stroke(); }
      texture.refresh(); texture.setFilter(Phaser.Textures.FilterMode.NEAREST); this.surfaceTextureKeys.add(textureKey);
      container.add(this.scene.add.image(originX, originY, textureKey).setOrigin(0));
    });
    return container;
  }

  private createVisual(object: EditorObject): EditorVisual {
    const asset = worldEditorAsset(object.assetId)!; let visual: EditorVisual;
    if (asset.source.kind === 'procedural') {
      const graphics = this.scene.add.graphics(); drawProcedural(graphics, asset.source.key); visual = graphics;
    } else if (asset.source.kind === 'vegetation') {
      const renderable = createVegetationRenderable(this.scene, { id: object.id, type: asset.source.type, x: object.x, y: object.y, scale: object.scale });
      visual = renderable.object; if (renderable.animated && object.id !== 'preview') this.animatedVisualIds.add(object.id);
    } else if (asset.source.kind === 'surface') {
      this.ensureSurfaceTexture(asset.source.key); visual = this.scene.add.tileSprite(object.x, object.y, object.width ?? 720, object.height ?? 520, `editor-surface-${asset.source.key}`);
    } else if (asset.source.kind === 'animated-object') {
      const sprite = this.scene.add.sprite(object.x, object.y, asset.source.key, 0).setOrigin(asset.origin.x, asset.origin.y);
      sprite.play(animatedObjectAnimationKey(asset.source.key)); visual = sprite; if (object.id !== 'preview') this.animatedVisualIds.add(object.id);
    } else if (asset.source.kind === 'animal') {
      const animal: AnimalTypeConfig = animalTypesConfig[asset.source.type];
      const animation = animal.animations[animal.defaultAnimation]!;
      const sprite = this.scene.add.sprite(object.x, object.y, animation.texture, 0).setOrigin(asset.origin.x, asset.origin.y);
      sprite.play(animalAnimationKey(asset.source.type, animal.defaultAnimation));
      setAnimalDirection(sprite, 1);
      visual = sprite; if (object.id !== 'preview') this.animatedVisualIds.add(object.id);
    } else visual = this.scene.add.image(object.x, object.y, asset.source.key).setOrigin(asset.origin.x, asset.origin.y);
    this.updateVisual(visual, object); return visual;
  }

  private updateVisual(visual: EditorVisual | undefined, object: EditorObject, tint = 0xffffff, alpha = 1) {
    if (!visual) return; const asset = worldEditorAsset(object.assetId)!;
    const animationScale = asset.source.kind === 'vegetation' && visual instanceof Phaser.GameObjects.Sprite ? vegetationTypesConfig[asset.source.type].animation.renderScale : 1;
    if (visual instanceof Phaser.GameObjects.TileSprite) visual.setSize(object.width ?? 720, object.height ?? 520);
    visual.setPosition(object.x, object.y).setScale(asset.baseScale * object.scale * animationScale).setRotation(object.rotation)
      .setDepth(asset.source.kind === 'surface' ? worldConfig.layers.ground + 5 : object.y).setAlpha(alpha);
    if ('setTint' in visual) visual.setTint(tint);
  }

  private select(kind: EditorSelectionKind, id: string, pointIndex: number | null = null) {
    this.selectedKind = kind; this.selectedId = id; this.selectedPointIndex = pointIndex; this.selectedValid = true; this.refreshSelection();
  }
  private clearSelection() { this.selectedId = null; this.selectedKind = null; this.selectedPointIndex = null; this.destroySelection(); }
  private refreshSelection() {
    if (!this.active || !this.selectedId || !this.selectedKind) { this.destroySelection(); return; }
    if (this.selectedKind === 'object') this.updateObjectSelection(this.history.layout.objects.find(object => object.id === this.selectedId));
    else if (this.selectedKind === 'territory') {
      this.selection?.setVisible(false); this.clearControlHandles(); this.renderTerritories();
      const territory = editorAnimalData(this.history.layout).territories.find(candidate => candidate.id === this.selectedId);
      if (territory?.shape === 'polygon') this.renderControlHandles(territory.points, this.selectedPointIndex ?? undefined);
    } else if (this.selectedKind === 'group') { this.selection?.setVisible(false); this.clearControlHandles(); }
    else {
      const points = this.selectedKind === 'road'
        ? editorRoads(this.history.layout).find(road => road.id === this.selectedId)?.points
        : editorWaters(this.history.layout).find(water => water.id === this.selectedId)?.points;
      if (points) this.renderControlHandles(points, this.selectedPointIndex ?? undefined);
    }
  }
  private updateObjectSelection(object?: EditorObject) {
    this.clearControlHandles(); if (!object || !this.active) { this.selection?.setVisible(false); return; }
    const asset = worldEditorAsset(object.assetId)!;
    this.selection ??= this.scene.add.circle(0, 0, 1).setFillStyle(0, 0).setStrokeStyle(3, 0x9fffc7, 0.95).setDepth(19_000);
    const radius = asset.source.kind === 'surface' ? Math.max(object.width ?? 0, object.height ?? 0) / 2 : asset.hitRadius * object.scale;
    this.selection.setPosition(object.x, object.y).setRadius(radius).setVisible(true);
  }
  private renderControlHandles(points: readonly Point[], activeIndex?: number) {
    this.selection?.setVisible(false); this.clearControlHandles();
    points.forEach((point, index) => this.controlHandles.push(this.scene.add.circle(point.x, point.y, index === activeIndex ? 11 : 8)
      .setFillStyle(index === activeIndex ? 0xffd36a : 0xdfffea, 1).setStrokeStyle(2, 0x123b31, 1).setDepth(19_200)));
  }
  private clearControlHandles() { this.controlHandles.forEach(handle => handle.destroy()); this.controlHandles = []; }
  private destroySelection() { this.selection?.destroy(); this.selection = undefined; this.clearControlHandles(); }

  private ensureSharedAnimations() {
    worldEditorCatalog.filter(asset => asset.source.kind === 'animated-object').forEach(asset => {
      if (asset.source.kind !== 'animated-object') return;
      const key = animatedObjectAnimationKey(asset.source.key);
      if (this.scene.textures.exists(asset.source.key) && !this.scene.anims.exists(key)) this.scene.anims.create({
        key, frames: this.scene.anims.generateFrameNumbers(asset.source.key, { start: 0, end: asset.source.frameCount - 1 }),
        frameRate: asset.source.frameRate, repeat: -1,
      });
    });
    Object.entries(animalTypesConfig).forEach(([type, animal]) => Object.entries(animal.animations).forEach(([animationId, animation]) => {
      const key = animalAnimationKey(type as keyof typeof animalTypesConfig, animationId as keyof typeof animal.animations);
      const start = animation.startFrame ?? 0;
      if (this.scene.textures.exists(animation.texture) && !this.scene.anims.exists(key)) this.scene.anims.create({
        key, frames: this.scene.anims.generateFrameNumbers(animation.texture, { start, end: start + animation.frameCount - 1 }),
        frameRate: animation.frameRate, repeat: animation.repeat,
      });
    }));
  }
  private ensureSurfaceTexture(key: EditorSurfaceKey) {
    const textureKey = `editor-surface-${key}`; if (this.scene.textures.exists(textureKey)) return;
    const size = 128; const graphics = this.scene.make.graphics({}, false);
    if (key === 'gravel') {
      graphics.fillStyle(0xb3a58d, 1).fillRect(0, 0, size, size);
      for (let index = 0; index < 90; index += 1) graphics.fillStyle(index % 2 ? 0xd1c1a5 : 0x8f8372, 0.75).fillEllipse((index * 47) % size, (index * 83) % size, 3 + index % 7, 2 + index % 4);
    } else if (key === 'asphalt') {
      graphics.fillStyle(0x4c504d, 1).fillRect(0, 0, size, size);
      for (let index = 0; index < 150; index += 1) graphics.fillStyle(index % 3 ? 0x70746f : 0x303431, 0.35).fillCircle((index * 37) % size, (index * 71) % size, 1 + index % 2);
    } else {
      graphics.fillStyle(0x8b7d6b, 1).fillRect(0, 0, size, size).lineStyle(2, 0x5f574d, 0.55);
      for (let y = 0; y <= size; y += 24) { graphics.lineBetween(0, y, size, y); for (let x = (y / 24) % 2 ? 16 : 0; x <= size; x += 32) graphics.lineBetween(x, y, x, y + 24); }
    }
    graphics.generateTexture(textureKey, size, size); graphics.destroy();
  }

  private destroyPreview() { this.preview?.destroy(); this.preview = undefined; }
  private showTransitionCursor(point: Point) {
    if (!this.transitionCursor) this.transitionCursor = this.scene.add.circle(point.x, point.y, this.brushSize / 2, 0xffffff, 0.035).setDepth(19_200);
    this.transitionCursor.setPosition(point.x, point.y); this.updateTransitionCursorSize(); this.updateTransitionCursorStyle();
  }
  private updateTransitionCursorSize() { this.transitionCursor?.setRadius(this.brushSize / 2); }
  private updateTransitionCursorStyle() {
    if (!this.transitionCursor) return;
    this.transitionCursor.setStrokeStyle(2 / this.scene.cameras.main.zoom, this.brushEraser ? 0xff9b9b : 0xb8ffe1, 0.95);
    this.transitionCursor.setFillStyle(this.brushEraser ? 0xff6b6b : 0x8dffcf, 0.035);
  }
  private destroyTransitionCursor() { this.transitionCursor?.destroy(); this.transitionCursor = undefined; }
  private updateCulling() {
    if (this.scene.time.now - this.lastCullAt < 250) return; this.lastCullAt = this.scene.time.now;
    const view = this.scene.cameras.main.worldView; const margin = 320;
    const layoutObjects = new Map(this.history.layout.objects.map(object => [object.id, object]));
    this.visuals.forEach((object, id) => {
      const layoutObject = layoutObjects.get(id); const asset = layoutObject ? worldEditorAsset(layoutObject.assetId) : null;
      const radius = layoutObject && asset ? asset.hitRadius * layoutObject.scale : 0;
      const bounds = object instanceof Phaser.GameObjects.Graphics
        ? { x: object.x - radius, y: object.y - radius, width: radius * 2, height: radius * 2 }
        : object.getBounds();
      const visible = visualBoundsVisible(bounds, view, margin);
      if (object instanceof Phaser.GameObjects.TileSprite) object.setVisible(visible);
      else setVegetationRenderableVisible(object, this.animatedVisualIds.has(id), visible);
    });
  }
  private rebuildCollisions() {
    this.colliderGroup.clear(true, true);
    this.obstacles.forEach(rect => {
      const zone = this.scene.add.rectangle(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height, 0xffffff, 0);
      this.scene.physics.add.existing(zone, true); this.colliderGroup.add(zone);
    });
    this.onObstaclesChanged(this.obstacles);
  }
  private emitState() {
    emitGameEvent('ui:editor-state', {
      active: this.active, mode: this.mode, assetId: this.assetId, layout: this.history.layout,
      selectedId: this.selectedId, selectedKind: this.selectedKind, selectedPointIndex: this.selectedPointIndex,
      selectedValid: this.selectedValid, canUndo: this.history.canUndo, canRedo: this.history.canRedo,
      roadMaterial: this.roadMaterial, roadWidth: this.roadWidth, waterKind: this.waterKind, waterWidth: this.waterWidth,
      drawingPoints: [...this.drawingPoints], terrainMaterial: this.terrainMaterial, brushSize: this.brushSize,
      brushSoftness: this.brushSoftness, brushIntensity: this.brushIntensity, brushEraser: this.brushEraser,
      transitionStrokeActive: this.transitionStroke.length > 0,
      animalTool: this.animalTool,
    });
  }

  destroy() {
    this.scene.game.events.off('editor-active', this.setActive, this); this.scene.game.events.off('editor-command', this.command, this);
    this.scene.input.off('pointermove', this.pointerMove, this); this.scene.input.off('pointerdown', this.pointerDown, this);
    this.scene.input.off('pointerup', this.pointerUp, this); this.scene.input.off('wheel', this.wheel, this);
    this.animalBehaviorSystem.destroy(); this.visuals.forEach(visual => visual.destroy()); this.roadGraphics.forEach(graphics => graphics.destroy()); this.waterGraphics.forEach(graphics => graphics.destroy());
    this.surfaceContainers.forEach(container => container.destroy(true)); this.surfaceTextureKeys.forEach(key => this.scene.textures.remove(key));
    this.preview?.destroy(); this.draftGraphics?.destroy(); this.territoryGraphics?.destroy(); this.destroyTransitionCursor(); this.transitionRenderer.destroy(); this.terrainPaintRenderer.destroy(); this.destroySelection(); this.colliderGroup.destroy(true);
  }
}

function queueEditorAsset(scene: Phaser.Scene, asset: (typeof worldEditorCatalog)[number]) {
    if (asset.source.kind === 'animal') {
      const animal: AnimalTypeConfig = animalTypesConfig[asset.source.type];
      const animations = Object.values(animal.animations) as AnimalAnimationConfig[];
      const textures = new Set(animations.map(animation => animation.texture));
      let queued = 0;
      textures.forEach(texture => {
        const textureAnimations = animations.filter(animation => animation.texture === texture);
        const endFrame = Math.max(...textureAnimations.map(animation => (animation.startFrame ?? 0) + animation.frameCount - 1));
        if (!scene.textures.exists(texture)) {
          scene.load.spritesheet(texture, assetsConfig.animals[texture], {
            frameWidth: animal.frame.width, frameHeight: animal.frame.height, endFrame,
          });
          queued += 1;
        }
      });
      return queued;
    }
    if (asset.source.kind === 'procedural' || asset.source.kind === 'surface' || scene.textures.exists(asset.source.key)) return 0;
    const url = asset.source.kind === 'vegetation' ? assetsConfig.vegetation[asset.source.key]
      : asset.source.kind === 'image' ? assetsConfig.images[asset.source.key] : assetsConfig.objects[asset.source.key];
    if (asset.source.kind === 'animated-object') scene.load.spritesheet(asset.source.key, url, { frameWidth: asset.source.frameWidth, frameHeight: asset.source.frameHeight, endFrame: asset.source.frameCount - 1 });
    else scene.load.image(asset.source.key, url);
    return 1;
}

export function preloadWorldEditorAssets(scene: Phaser.Scene, layout?: EditorLayout) {
  let queued = 0;
  const materialKeys = layout
    ? new Set<string>([...editorRoads(layout).map(road => road.material), ...(editorWaters(layout).length ? ['water'] : [])])
    : new Set(Object.keys(assetsConfig.editorMaterials));
  Object.entries(assetsConfig.editorMaterials).forEach(([key, url]) => {
    if (materialKeys.has(key) && !scene.textures.exists(`editor-material-${key}`)) {
      scene.load.image(`editor-material-${key}`, url); queued += 1;
    }
  });
  const selected = layout ? new Set(layout.objects.map(object => object.assetId)) : null;
  const animationSheets = new Set<string>();
  worldEditorCatalog.filter(asset => !selected || selected.has(asset.id)).forEach(asset => {
    queued += queueEditorAsset(scene, asset);
    if (asset.source.kind !== 'vegetation') return;
    const animation = vegetationTypesConfig[asset.source.type].animation;
    if (!animation.enabled || scene.textures.exists(animation.sheet) || animationSheets.has(animation.sheet)) return;
    animationSheets.add(animation.sheet);
    scene.load.spritesheet(animation.sheet, assetsConfig.vegetationAnimations[animation.sheet], {
      frameWidth: animation.frameWidth,
      frameHeight: animation.frameHeight,
      endFrame: animation.frameCount - 1,
    });
    queued += 1;
  });
  return queued;
}
