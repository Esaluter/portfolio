import {
  forestExpansionConfig,
  forestVegetationGenerationConfig,
  forestZonesConfig,
  cottageConfig,
  lakeConfig,
  riversConfig,
  pathsConfig,
  meadowVegetationInstancesConfig,
  vegetationInstancesConfig,
  workshopConfig,
  worldConfig,
  type CollisionRect,
  type ForestZoneConfig,
  type PathConfig,
  type Point,
  type VegetationInstanceConfig,
  type LegacyVegetationTypeId,
  type VegetationTypeId,
} from '../../config';
import { samplePath, type PathSample } from './pathGeometry';
import { vegetationCollision } from './vegetationGeometry';
import { distanceFromLakeBoundary, pointInLake } from './lakeGeometry';
import { distanceFromRiver, sampleRiver } from './riverGeometry';

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [items[index], items[target]] = [items[target], items[index]];
  }
  return items;
}

function expanded(rect: CollisionRect, padding: number): CollisionRect {
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

function rectanglesOverlap(a: CollisionRect, b: CollisionRect) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function distanceFromPath(point: Point, samples: readonly PathSample[]) {
  return Math.min(...samples.map(sample => Math.hypot(point.x - sample.x, point.y - sample.y) - sample.radius));
}

function candidateInZone(
  zone: ForestZoneConfig,
  type: LegacyVegetationTypeId,
  typeIndex: number,
  random: () => number,
): VegetationInstanceConfig {
  const bounds = forestExpansionConfig.bounds;
  const settings = forestVegetationGenerationConfig;
  const minX = Math.max(zone.x + settings.zoneInset, bounds.x + settings.outerMargin.x);
  const maxX = Math.min(zone.x + zone.width - settings.zoneInset, bounds.x + bounds.width - settings.outerMargin.x);
  const minY = Math.max(zone.y + settings.zoneInset, bounds.y + settings.outerMargin.top);
  const maxY = Math.min(zone.y + zone.height - settings.zoneInset, bounds.y + bounds.height - settings.outerMargin.bottom);
  return {
    id: `forest-${type}-${typeIndex + 1}`,
    type,
    x: Math.round(minX + random() * (maxX - minX)),
    y: Math.round(minY + random() * (maxY - minY)),
    scale: Number((0.92 + random() * 0.16).toFixed(3)),
  };
}

export function generateForestVegetation(
  seed = forestVegetationGenerationConfig.seed,
  paths: readonly PathConfig[] = pathsConfig,
): VegetationInstanceConfig[] {
  const settings = forestVegetationGenerationConfig;
  const random = seededRandom(seed);
  const zones = forestZonesConfig.filter(zone => !settings.excludedZoneIds.includes(zone.id));
  const requests = (Object.keys(settings.counts) as LegacyVegetationTypeId[])
    .flatMap(type => Array.from({ length: settings.counts[type] }, (_, typeIndex) => ({ type, typeIndex })));
  const zoneSchedule = shuffle(
    Array.from({ length: requests.length }, (_, index) => zones[index % zones.length]),
    random,
  );
  const pathSamples = paths.flatMap(path => samplePath(path));
  const placed: VegetationInstanceConfig[] = [];
  const occupied = [...vegetationInstancesConfig];
  const buildingCollisions = [cottageConfig, workshopConfig].map(building => ({
    x: building.x + building.collision.offsetX,
    y: building.y + building.collision.offsetY,
    width: building.collision.width,
    height: building.collision.height,
  }));
  const riverSamples = riversConfig.map(river => sampleRiver(river));

  requests.forEach((request, requestIndex) => {
    const zone = zoneSchedule[requestIndex];
    let accepted: VegetationInstanceConfig | undefined;
    for (let attempt = 0; attempt < settings.maxAttemptsPerInstance; attempt += 1) {
      const candidate = candidateInZone(zone, request.type, request.typeIndex, random);
      const collision = expanded(vegetationCollision(candidate), settings.collisionPadding);
      const tooCloseToPath = distanceFromPath(candidate, pathSamples) < settings.pathClearance;
      const tooCloseToSpawn = Math.hypot(candidate.x - worldConfig.spawn.x, candidate.y - worldConfig.spawn.y) < settings.spawnClearance;
      const tooCloseToWorkshop = Math.hypot(candidate.x - workshopConfig.x, candidate.y - workshopConfig.y) < settings.workshopClearance;
      const tooCloseToLake = pointInLake(candidate, lakeConfig)
        || distanceFromLakeBoundary(candidate, lakeConfig) < settings.lakeClearance;
      const tooCloseToRiver = riverSamples.some(samples => distanceFromRiver(candidate, samples) < settings.riverClearance);
      const tooCloseToBase = occupied.some(instance =>
        Math.hypot(candidate.x - instance.x, candidate.y - instance.y) < settings.minimumBaseDistance);
      const overlapsCollision = occupied.some(instance =>
        rectanglesOverlap(collision, expanded(vegetationCollision(instance), settings.collisionPadding)));
      const overlapsBuilding = buildingCollisions.some(building => rectanglesOverlap(collision, building));
      if (!tooCloseToPath && !tooCloseToSpawn && !tooCloseToWorkshop && !tooCloseToLake && !tooCloseToRiver && !tooCloseToBase && !overlapsCollision && !overlapsBuilding) {
        accepted = candidate;
        break;
      }
    }
    if (!accepted) throw new Error(`Unable to place vegetation instance ${request.type}:${request.typeIndex}`);
    placed.push(accepted);
    occupied.push(accepted);
  });
  return placed;
}

export function createWorldVegetationInstances() {
  return [...vegetationInstancesConfig, ...generateForestVegetation(), ...meadowVegetationInstancesConfig];
}

export function vegetationZone(instance: VegetationInstanceConfig) {
  return forestZonesConfig.find(zone =>
    instance.x >= zone.x && instance.x < zone.x + zone.width
    && instance.y >= zone.y && instance.y < zone.y + zone.height);
}

export function vegetationTypeCounts(instances: readonly VegetationInstanceConfig[]) {
  return instances.reduce<Partial<Record<VegetationTypeId, number>>>((counts, instance) => {
    counts[instance.type] = (counts[instance.type] ?? 0) + 1;
    return counts;
  }, {});
}
