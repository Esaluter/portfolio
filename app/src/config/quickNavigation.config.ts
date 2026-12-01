import { cottageConfig } from './cottage.config';
import type { Point } from './types';
import { workshopConfig } from './workshop.config';
import { worldConfig } from './world.config';
import { worldLocationsConfig } from './worldLocations.config';
import { worldEditorAsset } from './worldEditor.config';

export type QuickNavigationDestination = {
  id: 'start' | 'cottage' | 'workshop' | 'analytics' | 'games' | 'cinema' | 'github' | 'warehouse' | 'observatory';
  labelKey: string;
  point: Point;
  icon: string;
};

const worldLocation = (id: 'analytics' | 'games' | 'cinema' | 'github' | 'warehouse') =>
  worldLocationsConfig.find(location => location.id === id)!;

export const quickNavigationDestinations: readonly QuickNavigationDestination[] = [
  { id: 'start', labelKey: 'quick.start', point: worldConfig.spawn, icon: '⌂' },
  { id: 'cottage', labelKey: 'location.cottage.title', point: cottageConfig.interaction, icon: '⌂' },
  { id: 'workshop', labelKey: 'location.workshop.title', point: workshopConfig.interaction, icon: '◇' },
  ...(['analytics', 'games', 'cinema', 'github', 'warehouse'] as const).map(id => {
    const location = worldLocation(id);
    return { id, labelKey: location.titleKey, point: location.interaction, icon: id === 'games' ? '◆' : id === 'cinema' ? '●' : id === 'github' ? '⌘' : id === 'warehouse' ? '▣' : '◈' };
  }),
];

const editorDestinationAssets = [
  ['cottage', 'building-cottage', 'location.cottage.title', '⌂'],
  ['workshop', 'building-workshop', 'location.workshop.title', '◇'],
  ['analytics', 'building-analytics', 'location.analytics.title', '◈'],
  ['games', 'game-snake-arcade', 'location.games.title', '◆'],
  ['cinema', 'building-cinema', 'location.cinema.title', '●'],
  ['github', 'building-github', 'location.github.title', '⌘'],
  ['warehouse', 'building-warehouse', 'location.warehouse.title', '▣'],
] as const;

const primaryObservatoryAssetIds = [
  'building-observatory-1',
  'building-observatory-2',
  'building-observatory-3',
] as const;

export function quickNavigationForLayout(layout: { objects: readonly { assetId: string; x: number; y: number; scale: number }[] }): QuickNavigationDestination[] {
  const destinations: QuickNavigationDestination[] = [{ id: 'start', labelKey: 'quick.start', point: worldConfig.spawn, icon: '⌂' }];
  editorDestinationAssets.forEach(([id, assetId, labelKey, icon]) => {
    const object = layout.objects.find(candidate => candidate.assetId === assetId);
    const interaction = worldEditorAsset(assetId)?.interaction;
    if (!object || !interaction) return;
    destinations.push({ id, labelKey, icon, point: { x: object.x + interaction.offsetX * object.scale, y: object.y + interaction.offsetY * object.scale } });
  });
  for (const assetId of primaryObservatoryAssetIds) {
    const object = layout.objects.find(candidate => candidate.assetId === assetId);
    const interaction = worldEditorAsset(assetId)?.interaction;
    if (!object || !interaction) continue;
    destinations.push({
      id: 'observatory',
      labelKey: 'quick.observatory',
      icon: '🔭',
      point: { x: object.x + interaction.offsetX * object.scale, y: object.y + interaction.offsetY * object.scale },
    });
    break;
  }
  return destinations;
}
