import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AnalyticsPrivacy } from '../analytics/AnalyticsPrivacy';
import { analytics } from '../analytics/metrica';
import { quickNavigationForLayout, type Lang, type PanelId, type QuickNavigationDestination } from '../config';
import { GameCanvas } from '../components/GameCanvas';
import { Panel } from '../components/Panel';
import { PerformanceProbe } from '../components/PerformanceProbe';
import { WorldMap, type WorldMapPosition } from '../components/WorldMap';
import { WorldEditorPanel } from '../components/WorldEditorPanel';
import { WorldLoadingScreen } from '../components/WorldLoadingScreen';
import { WelcomeDialog } from '../components/WelcomeDialog';
import { QuickNavigationPanel } from '../components/QuickNavigationPanel';
import { MobileNotice } from '../components/MobileNotice';
import { isEditableTarget, worldMapKeyAction } from '../components/worldMapGeometry';
import { emitGameEvent, onGameEvent } from '../game/events';
import { isWaterPreviewMode } from '../game/previewMode';
import { panelStateReducer } from '../game/systems/panelState';
import { saveFoundationPosition } from '../game/systems/foundationReturnState';
import { patchSave } from '../game/systems/saveState';
import { siteBase } from '../config/sitePaths';
import { readSiteLanguage, saveSiteLanguage } from '../i18n/siteLanguage';
import { translate as tr } from '../i18n/translations';
import { isWorldEditorAvailable, type EditorCommand, type EditorUiState } from '../game/systems/worldEditorModel';
import type { WorldLoadState } from '../game/createGame';

export function WorldFoundationApp() {
  const waterPreview = isWaterPreviewMode();
  const [lang, setLang] = useState<Lang>(readSiteLanguage);
  const [position, setPosition] = useState<WorldMapPosition | null>(null);
  const [panel, dispatchPanel] = useReducer(panelStateReducer, null as PanelId);
  const [mapOpen, setMapOpen] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [quickOpen, setQuickOpen] = useState(false);
  const [editorState, setEditorState] = useState<EditorUiState | null>(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [worldLoad, setWorldLoad] = useState<WorldLoadState>({ stage: 'preparing', progress: 0 });
  const editorAvailable = isWorldEditorAvailable() && !waterPreview && worldLoad.stage === 'ready';
  const quickDestinations = editorState ? quickNavigationForLayout(editorState.layout) : [];
  const latestPosition = useRef<WorldMapPosition | null>(null);
  useEffect(() => {
    if (!waterPreview) analytics.view({ kind: 'world' });
  }, [waterPreview]);
  useEffect(() => {
    const cleanups = [
      onGameEvent('ui:position', ({ x, y, view }) => setPosition({ x, y, view })),
      onGameEvent('ui:panel', ({ panel: next }) => next
        ? dispatchPanel({ type: 'open', panel: next })
        : dispatchPanel({ type: 'close' })),
      onGameEvent('ui:prompt', ({ labelKey }) => setPrompt(labelKey)),
      onGameEvent('ui:editor-state', setEditorState),
      onGameEvent('ui:editor-loading', setEditorLoading),
    ];
    return () => cleanups.forEach(cleanup => cleanup());
  }, []);
  useEffect(() => { latestPosition.current = position; }, [position]);
  useEffect(() => {
    const save = () => { if (latestPosition.current) saveFoundationPosition(latestPosition.current); };
    const timer = window.setInterval(save, 1_000);
    addEventListener('pagehide', save);
    return () => { window.clearInterval(timer); removeEventListener('pagehide', save); save(); };
  }, []);
  useEffect(() => {
    saveSiteLanguage(lang);
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState({}, '', url);
  }, [lang]);
  useEffect(() => {
    (window as Window & { __portfolioGame?: { events: { emit: (name: string, value: boolean) => void } } })
      .__portfolioGame?.events.emit('ui-lock', Boolean(panel || mapOpen || editorOpen || welcomeOpen || quickOpen));
  }, [editorOpen, mapOpen, panel, quickOpen, welcomeOpen, worldLoad.stage]);
  const setEditor = useCallback((active: boolean) => {
    if (!editorAvailable) return;
    if (active) { setMapOpen(false); dispatchPanel({ type: 'close' }); }
    setEditorOpen(active);
    (window as Window & { __portfolioGame?: { events: { emit: (name: string, value: boolean) => void } } })
      .__portfolioGame?.events.emit('editor-active', active);
  }, [editorAvailable]);
  const editorCommand = (command: EditorCommand) => {
    (window as Window & { __portfolioGame?: { events: { emit: (name: string, value: EditorCommand) => void } } })
      .__portfolioGame?.events.emit('editor-command', command);
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mapAction = worldMapKeyAction(event.code, event.key, event.repeat, isEditableTarget(event.target));
      if (event.code === 'F2' && editorAvailable && !event.repeat && !isEditableTarget(event.target)) {
        event.preventDefault();
        setEditor(!editorOpen);
        return;
      }
      if (mapAction === 'close') {
        if (welcomeOpen) { setWelcomeOpen(false); patchSave({ introSeen: true }); return; }
        if (quickOpen) { setQuickOpen(false); return; }
        if (editorOpen) { setEditor(false); return; }
        if (mapOpen) setMapOpen(false);
        else dispatchPanel({ type: 'escape' });
      }
      if (mapAction === 'toggle') {
        if (waterPreview || editorOpen || welcomeOpen || quickOpen) return;
        event.preventDefault();
        dispatchPanel({ type: 'close' });
        setMapOpen(value => !value);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [editorAvailable, editorOpen, mapOpen, quickOpen, setEditor, waterPreview, welcomeOpen]);

  const openPanel = (next: Exclude<PanelId, null>) => {
    setMapOpen(false);
    dispatchPanel({ type: 'open', panel: next });
  };
  const closeWelcome = () => { patchSave({ introSeen: true }); setWelcomeOpen(false); };
  const openQuickNavigation = () => { setMapOpen(false); dispatchPanel({ type: 'close' }); setQuickOpen(true); };
  const quickTravel = (destination: QuickNavigationDestination) => {
    emitGameEvent('game:teleport', destination.point);
    saveFoundationPosition(destination.point);
    setQuickOpen(false);
  };

  return <main className="app-shell world-foundation-shell" data-world-stage={worldLoad.stage}>
    <GameCanvas onReady={() => setWorldLoad({ stage: 'ready', progress: 1 })} onState={setWorldLoad}
      onError={message => setWorldLoad({ stage: 'error', progress: 0, message })} />
    {!waterPreview && <WorldLoadingScreen state={worldLoad} onRetry={() => location.reload()} />}
    <PerformanceProbe position={position} editor={editorOpen} />
    {editorAvailable && <button className="world-editor-toggle" disabled={editorLoading} onClick={() => setEditor(!editorOpen)}>{editorLoading ? 'F2 · LOADING…' : 'F2 · EDIT'}</button>}
    {!waterPreview && <button className="foundation-language" onClick={() => {
      const next = lang === 'ru' ? 'en' : 'ru';
      setLang(next);
      analytics.goal('language_change', { language: next === 'ru' ? 'RU' : 'EN' });
    }} aria-label={tr(lang, 'aria.lang')}>{lang.toUpperCase()}</button>}
    {!waterPreview && <button className="foundation-info" onClick={() => { setQuickOpen(false); setWelcomeOpen(true); }} aria-label={tr(lang, 'info.open')}>ⓘ</button>}
    {!waterPreview && <button className="foundation-quick-toggle" onClick={openQuickNavigation} aria-label={tr(lang, 'quick.title')}>⌖ <span>{tr(lang, 'quick.toggle')}</span></button>}
    {!waterPreview && <WorldMap lang={lang} position={position} layout={editorState?.layout} largeOpen={mapOpen} onOpenLarge={() => { dispatchPanel({ type: 'close' }); setMapOpen(true); }} onCloseLarge={() => setMapOpen(false)} onOpenPanel={openPanel} />}
    <aside className="foundation-hud" aria-label="Техническая информация">
      <strong>{waterPreview ? 'Living Water' : 'World Foundation'}</strong>
      <span>{waterPreview ? 'Material preview · Sprint 007' : (lang === 'ru' ? 'WASD / стрелки · Shift — бег · клик' : 'WASD / arrows · Shift to run · click')}</span>
      {!waterPreview && position && <output>x {Math.round(position.x)} · y {Math.round(position.y)}</output>}
      {!waterPreview && <a className="foundation-catalog" href={`${siteBase}?lang=${lang}`} target="_blank" rel="noopener noreferrer">{tr(lang, 'portfolio.title')} ↗</a>}
    </aside>
    {!waterPreview && <div className={`interaction-prompt ${prompt && !panel && !mapOpen ? 'visible' : ''}`}><kbd>E</kbd><span>{prompt ? tr(lang, prompt) : ''}</span></div>}
    {panel && <Panel panel={panel} lang={lang} onClose={() => dispatchPanel({ type: 'close' })} />}
    {welcomeOpen && !waterPreview && <WelcomeDialog lang={lang} onClose={closeWelcome} />}
    {!waterPreview && <MobileNotice lang={lang} />}
    {!waterPreview && <AnalyticsPrivacy lang={lang} renderControl={quickOpen ? control =>
      <QuickNavigationPanel lang={lang} destinations={quickDestinations} onTravel={quickTravel} onClose={() => setQuickOpen(false)} analyticsSettings={control} />
      : undefined} />}
    {editorAvailable && editorOpen && !editorLoading && editorState && <WorldEditorPanel lang={lang} state={editorState} onCommand={editorCommand} onExit={() => setEditor(false)} />}
  </main>;
}
