import { useEffect, useState } from 'react';
import type { EffectsQuality, Lang, PanelId } from '../config';
import { GameCanvas } from '../components/GameCanvas';
import { Panel } from '../components/Panel';
import { onGameEvent } from '../game/events';
import { translate as tr } from '../i18n/translations';
import { MiniMap } from '../components/MiniMap';
import { audioManager } from '../game/systems/audioManager';
import { clearSave, defaultSave, loadSave, patchSave } from '../game/systems/saveState';
import { clearTransition, loadTransition } from '../game/systems/transitionState';
import { contextFromSave, launchProject } from '../game/systems/projectLauncher';

export function App() {
  const initialSave=loadSave(); const returnId=new URLSearchParams(location.search).get('returnFrom');const returning=Boolean(returnId&&loadTransition()?.externalApp===returnId);
  const [lang,setLang] = useState<Lang>(() => new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : (initialSave?.language??'ru'));
  const [panel,setPanel] = useState<PanelId>(null); const [menu,setMenu] = useState(false); const [intro,setIntro] = useState(!returning);
  const [sound,setSound]=useState(initialSave?.audio.enabled??false);const[volume,setVolume]=useState(initialSave?.audio.volume??.68);const[effects,setEffects]=useState<EffectsQuality>(initialSave?.effects??'full');const[position,setPosition]=useState<{sceneId:string;x:number;y:number}|null>(null);
  const [prompt,setPrompt] = useState<string|null>(null); const [place,setPlace] = useState('place.valley'); const [toast,setToast] = useState<string|null>(null);
  const locked = Boolean(panel || menu || intro);
  useEffect(() => { document.documentElement.lang=lang; const url=new URL(location.href); url.searchParams.set('lang',lang); history.replaceState({},'',url);patchSave({language:lang}); },[lang]);
  useEffect(()=>{audioManager.configure(sound,volume);patchSave({audio:{enabled:sound,volume}})},[sound,volume]);
  useEffect(()=>{patchSave({effects});(window as Window & {__portfolioGame?:{events:{emit:(n:string,v:EffectsQuality)=>void}}}).__portfolioGame?.events.emit('effects-toggle',effects)},[effects]);
  useEffect(() => {
    const cleanups=[onGameEvent('ui:panel',({panel:p})=>setPanel(p)),onGameEvent('ui:prompt',({labelKey})=>setPrompt(labelKey)),onGameEvent('ui:place',({titleKey})=>setPlace(titleKey)),onGameEvent('ui:position',p=>setPosition(p)),onGameEvent('ui:toast',({messageKey})=>{setToast(messageKey); window.setTimeout(()=>setToast(null),2600);})];
    return () => cleanups.forEach(fn=>fn());
  },[]);
  useEffect(() => { const game=(window as Window & { __portfolioGame?: { events:{ emit:(n:string,v:boolean)=>void } } }).__portfolioGame; game?.events.emit('ui-lock',locked); },[locked]);
  useEffect(() => { const onKey=(e:KeyboardEvent)=>{ if(e.key==='Escape'){setPanel(null);setMenu(false);setIntro(false);} }; addEventListener('keydown',onKey); return()=>removeEventListener('keydown',onKey); },[]);
  useEffect(()=>{const open=(event:Event)=>setPanel((event as CustomEvent<Exclude<PanelId,null>>).detail);addEventListener('portfolio:panel',open);return()=>removeEventListener('portfolio:panel',open)},[]);
  const openPanel=(id:Exclude<PanelId,null>)=>{setMenu(false);setPanel(id)};
  const begin=()=>{patchSave({introSeen:true});audioManager.start();setIntro(false)};
  const restart=()=>{clearSave();clearTransition();const fresh=defaultSave();fresh.language=lang;localStorage.setItem('portfolio-v2-save',JSON.stringify(fresh));location.assign(`${import.meta.env.BASE_URL}?lang=${lang}`)};
  return <main className="app-shell">
    <GameCanvas />
    <div className="vignette" />
    <header className="topbar">
      <div className="identity"><span className="sigil">E</span><div><p>{tr(lang,'brand.eyebrow')}</p><strong>{tr(lang,'brand.title')}</strong></div></div>
      <div className="place"><span>{tr(lang,'footer.chapter')}</span><strong>{tr(lang,place)}</strong></div>
      <div className="top-actions"><button className="lang" onClick={()=>setLang(lang==='ru'?'en':'ru')} aria-label={tr(lang,'aria.lang')}>{lang.toUpperCase()}</button><button className="menu-button" onClick={()=>setMenu(true)}><i/><i/>{tr(lang,'nav.menu')}</button></div>
    </header>
    <aside className="chapter-mark"><span>01</span><i/><b>{tr(lang,'place.valley')}</b></aside>
    <MiniMap lang={lang} position={position}/>
    <div className={`interaction-prompt ${prompt&&!locked?'visible':''}`}><kbd>E</kbd><span>{prompt ? tr(lang,prompt) : ''}</span></div>
    <footer className="footer-hud"><span>{tr(lang,'brand.status')}</span><div className="compass"><i>N</i><b>◆</b></div></footer>
    {toast && <div className="toast">{tr(lang,toast)}</div>}
    {intro && <div className="intro">
      <div className="intro-card"><p className="eyebrow">{tr(lang,'intro.kicker')}</p><h1>{tr(lang,initialSave?.introSeen?'save.continueTitle':'intro.title')}</h1><p>{tr(lang,initialSave?.introSeen?'save.continueBody':'intro.body')}</p><button onClick={begin}>{tr(lang,initialSave?.introSeen?'save.continue':'nav.explore')} <span>→</span></button>{initialSave?.introSeen&&<button className="secondary-action" onClick={restart}>{tr(lang,'save.restart')}</button>}<small>{tr(lang,'intro.hint')}</small></div>
    </div>}
    {menu && <div className="menu-drawer"><button className="panel-close" onClick={()=>setMenu(false)}>×</button><p className="eyebrow">{tr(lang,'brand.eyebrow')}</p><h2>{tr(lang,'nav.menu')}</h2><nav><button onClick={()=>openPanel('about')}><span>01</span>{tr(lang,'nav.about')}</button><button onClick={()=>openPanel('projects')}><span>02</span>{tr(lang,'nav.projects')}</button><button onClick={()=>openPanel('findings')}><span>03</span>{tr(lang,'nav.findings')}</button><button onClick={()=>openPanel('contact')}><span>04</span>{tr(lang,'nav.contact')}</button><button onClick={()=>openPanel('controls')}><span>05</span>{tr(lang,'nav.controls')}</button></nav><div className="quick-access"><span>{tr(lang,'nav.quick')}</span>{(['analytics','laboratory','cinema'] as const).map(id=><button key={id} onClick={()=>launchProject(id,contextFromSave(lang))}>{tr(lang,`project.${id}.title`)} ↗</button>)}</div><section className="settings"><label><span>{tr(lang,'settings.sound')}</span><input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/></label><label><span>{tr(lang,'settings.volume')}</span><input type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label><label><span>{tr(lang,'settings.effects')}</span><select value={effects} onChange={e=>setEffects(e.target.value as EffectsQuality)}><option value="full">{tr(lang,'settings.effectsFull')}</option><option value="reduced">{tr(lang,'settings.effectsReduced')}</option><option value="off">{tr(lang,'settings.effectsOff')}</option></select></label></section><p className="mobile-note">{tr(lang,'mobile.note')}</p></div>}
    {panel && <Panel panel={panel} lang={lang} onClose={()=>setPanel(null)} />}
  </main>;
}
