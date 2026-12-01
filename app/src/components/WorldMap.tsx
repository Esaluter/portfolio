import { memo, useState, type CSSProperties } from 'react';
import {
  groundMapConfig,
  worldConfig,
  worldMapLandmarks,
  type Lang,
  type PanelId,
} from '../config';
import { translate as tr } from '../i18n/translations';
import { clampCameraView, pointsToSvg, worldPercent, type CameraView } from './worldMapGeometry';

export type WorldMapPosition = { x: number; y: number; view: CameraView };

const StaticWorldGeometry = memo(function StaticWorldGeometry() {
  const surfaceClass = (surface: (typeof groundMapConfig.regions)[number]['surface']) => ({
    snow: 'world-map-snow',
    'desert-sand': 'world-map-desert',
    'rocky-soil': 'world-map-desert',
    jungle: 'world-map-jungle',
    'dark-forest': 'world-map-dark-forest',
    'forest-meadow': 'world-map-meadow',
    grass: 'world-map-ground',
    'dry-grass': 'world-map-ground',
  })[surface];
  return <svg className="world-map-static" viewBox={`${worldConfig.x} ${worldConfig.y} ${worldConfig.width} ${worldConfig.height}`} aria-hidden="true">
    <rect x={worldConfig.x} y={worldConfig.y} width={worldConfig.width} height={worldConfig.height} className="world-map-ground" />
    {groundMapConfig.regions.map(region => region.clipPoints
      ? <polygon key={region.id} points={pointsToSvg(region.clipPoints)} className={`${surfaceClass(region.surface)} ${region.id}`} />
      : <rect key={region.id} x={region.x} y={region.y} width={region.width} height={region.height} className={`${surfaceClass(region.surface)} ${region.id}`} />)}
  </svg>;
});

type MapLandmark = {
  id: string; titleKey: string; descriptionKey: string; x: number; y: number;
  panel: Exclude<PanelId, null>; markerColor: string;
};

type MapEditorLayout = { objects: readonly { id: string; assetId: string; x: number; y: number }[]; roads?: readonly { id: string; width: number; points: readonly { x: number; y: number }[] }[]; waters?: readonly { id: string; kind: 'river' | 'lake'; width: number; points: readonly { x: number; y: number }[] }[] };

const observatoryLandmark: MapLandmark = {
  id: 'observatory', titleKey: 'panel.observatory.title', descriptionKey: 'panel.observatory.lead',
  x: 0, y: 0, panel: 'observatory', markerColor: '#a9c8ff',
};

function MapViewport({ position, landmarks, layout, large = false }: { position: WorldMapPosition; landmarks: readonly MapLandmark[]; layout?: MapEditorLayout; large?: boolean }) {
  const view = clampCameraView(position.view, worldConfig);
  return <div className={`world-map-viewport ${large ? 'large' : ''}`} style={{ aspectRatio: `${worldConfig.width}/${worldConfig.height}` }}>
    <StaticWorldGeometry />
    <svg className="world-map-live" viewBox={`${worldConfig.x} ${worldConfig.y} ${worldConfig.width} ${worldConfig.height}`} aria-hidden="true">
      {layout?.waters?.map(water => water.kind === 'lake'
        ? <polygon key={water.id} points={pointsToSvg(water.points)} fill="#4f98a8" opacity=".9" />
        : <polyline key={water.id} points={pointsToSvg(water.points)} fill="none" stroke="#4f98a8" strokeWidth={water.width} strokeLinecap="round" strokeLinejoin="round" />)}
      {layout?.roads?.map(road => <polyline key={road.id} points={pointsToSvg(road.points)} fill="none" stroke="#9b866d" strokeWidth={road.width} strokeLinecap="round" strokeLinejoin="round" />)}
      <rect
        x={view.x} y={view.y} width={view.width} height={view.height}
        className="world-map-camera"
        fill="none" stroke="rgba(255,255,255,.72)" strokeWidth={large ? 1.5 : 1}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={position.x} cy={position.y} r={large ? 48 : 62} className="world-map-player" />
    </svg>
    {landmarks.map(landmark => <span
      key={landmark.id}
      className="world-map-dot"
      style={{ left: worldPercent(landmark.x, worldConfig.width, worldConfig.x), top: worldPercent(landmark.y, worldConfig.height, worldConfig.y), '--marker': landmark.markerColor } as CSSProperties}
    />)}
  </div>;
}

export function WorldMap({
  lang,
  position,
  largeOpen,
  onOpenLarge,
  onCloseLarge,
  onOpenPanel,
  layout,
}: {
  lang: Lang;
  position: WorldMapPosition | null;
  largeOpen: boolean;
  onOpenLarge: () => void;
  onCloseLarge: () => void;
  onOpenPanel: (panel: Exclude<PanelId, null>) => void;
  layout?: MapEditorLayout;
}) {
  const [expanded, setExpanded] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('analytics');
  if (!position) return null;
  const byAsset = new Map([
    ['building-cottage', worldMapLandmarks.find(item => item.id === 'cottage')!],
    ['building-workshop', worldMapLandmarks.find(item => item.id === 'workshop')!],
    ['building-analytics', worldMapLandmarks.find(item => item.id === 'analytics')!],
    ['game-snake-arcade', worldMapLandmarks.find(item => item.id === 'games')!],
    ['building-cinema', worldMapLandmarks.find(item => item.id === 'cinema')!],
    ['building-github', worldMapLandmarks.find(item => item.id === 'github')!],
    ['building-warehouse', worldMapLandmarks.find(item => item.id === 'warehouse')!],
    ['building-observatory-1', observatoryLandmark],
    ['building-observatory-2', observatoryLandmark],
    ['building-observatory-3', observatoryLandmark],
  ]);
  const landmarks: MapLandmark[] = layout ? layout.objects.flatMap(object => {
    const definition = byAsset.get(object.assetId);
    return definition ? [{ ...definition, id: object.id, x: object.x, y: object.y }] : [];
  }) : [...worldMapLandmarks];
  const selected = landmarks.find(landmark => landmark.id === selectedId) ?? landmarks[0];
  return <>
    <aside className={`foundation-minimap ${expanded ? '' : 'collapsed'}`} aria-label={tr(lang, 'map.title')}>
      <button className="foundation-map-toggle" onClick={event => { event.stopPropagation(); setExpanded(value => !value); }} aria-label={tr(lang, expanded ? 'map.collapse' : 'map.expand')}>{expanded ? '−' : '⌖'}</button>
      {expanded && <button className="foundation-map-open" onClick={onOpenLarge} aria-label={tr(lang, 'map.open')}>
        <span>{tr(lang, 'map.title')}</span>
        <MapViewport position={position} landmarks={landmarks} layout={layout} />
        <small>M · {tr(lang, 'map.open')}</small>
      </button>}
    </aside>
    {largeOpen && <div className="world-map-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && onCloseLarge()}>
      <section className="world-map-dialog" role="dialog" aria-modal="true" aria-labelledby="world-map-title">
        <button className="panel-close" onClick={onCloseLarge} aria-label={tr(lang, 'nav.close')}>×</button>
        <header><p className="eyebrow">{tr(lang, 'map.world')}</p><h2 id="world-map-title">{tr(lang, 'map.worldTitle')}</h2></header>
        <div className="world-map-layout">
          <div className="world-map-main">
            <MapViewport position={position} landmarks={landmarks} layout={layout} large />
            {landmarks.map(landmark => <button
              key={landmark.id}
              className={`world-map-marker ${selected.id === landmark.id ? 'selected' : ''}`}
              style={{ left: worldPercent(landmark.x, worldConfig.width, worldConfig.x), top: worldPercent(landmark.y, worldConfig.height, worldConfig.y), '--marker': landmark.markerColor } as CSSProperties}
              onClick={() => setSelectedId(landmark.id)}
              aria-label={tr(lang, landmark.titleKey)}
              title={tr(lang, landmark.titleKey)}
            ><span /></button>)}
          </div>
          {selected && <aside className="world-map-location-card">
            <span>{tr(lang, 'map.location')}</span>
            <h3>{tr(lang, selected.titleKey)}</h3>
            <p>{tr(lang, selected.descriptionKey)}</p>
            <button onClick={() => { onCloseLarge(); onOpenPanel(selected.panel); }}>{tr(lang, 'map.openLocation')} <b>→</b></button>
          </aside>}
        </div>
        <footer><span><i className="map-key player" />{tr(lang, 'map.you')}</span><span><i className="map-key camera" />{tr(lang, 'map.currentView')}</span><span><i className="map-key location" />{tr(lang, 'map.locations')}</span><kbd>M</kbd></footer>
      </section>
    </div>}
  </>;
}
