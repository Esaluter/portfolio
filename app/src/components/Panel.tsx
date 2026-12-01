import type { Lang, PanelId } from '../config';
import { cottagePanelConfig, locationsConfig, NASA_OBSERVATORY_URL, projectList, projectsConfig } from '../config';
import { translate as tr } from '../i18n/translations';
import { loadSave } from '../game/systems/saveState';
import { contextFromSave, launchProject } from '../game/systems/projectLauncher';

export function Panel({ panel, lang, onClose }: { panel: Exclude<PanelId,null>; lang: Lang; onClose: () => void }) {
  const cottage = panel === 'cottage';
  const laboratory = panel === 'laboratory';
  const analytics = panel === 'analytics';
  const cinema = panel === 'cinema';
  const games = panel === 'games';
  const github = panel === 'github';
  const warehouse = panel === 'warehouse';
  const observatory = panel === 'observatory';
  const worldInfo = panel === 'worldInfo';
  const lore = observatory || worldInfo;
  const laboratoryProject = projectsConfig.laboratory;
  const prefix = cottage ? 'panel.about' : `panel.${panel}`;
  const controls = panel === 'controls'; const projects = panel === 'projects';
  const projectLocation = github || warehouse;
  const locationPanel = analytics || cinema || games || projectLocation;
  const featuredProject = analytics ? projectsConfig.analytics : cinema ? projectsConfig.cinema : github ? projectsConfig.github : warehouse ? projectsConfig.warehouse : null;
  const gameProjects = ['snake', 'uselessBox', 'hunters', 'moneyButton'] as const;
  const localizedHref = (href: string) => `${href}${href.includes('?') ? '&' : '?'}lang=${lang}`;
  const aboutParagraphs = cottage ? tr(lang,cottagePanelConfig.about.bodyKey).split(/\n\s*\n/) : [];
  const findings=Object.values(locationsConfig).flatMap(scene=>scene.interactions.filter(item=>item.kind==='finding'));const discovered=loadSave()?.findings??[];
  return <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className={`panel ${cottage ? 'cottage-panel' : ''} ${lore ? `lore-panel ${observatory ? 'observatory-panel' : 'world-info-panel'}` : ''}`} role="dialog" aria-modal="true" aria-labelledby="panel-title">
      <button className="panel-close" onClick={onClose} aria-label={tr(lang,'nav.close')}>×</button>
      <p className="eyebrow">{tr(lang,laboratory ? 'panel.projects.kicker' : locationPanel ? `panel.${panel}.kicker` : `${prefix}.kicker`)}</p>
      <h2 id="panel-title">{tr(lang,laboratory ? laboratoryProject.titleKey : featuredProject ? featuredProject.titleKey : cottage ? 'panel.cottage.title' : `${prefix}.title`)}</h2>
      {!controls && !cottage && !laboratory && !locationPanel && !lore && <p className="panel-copy">{tr(lang,`${prefix}.body`)}</p>}
      {lore && <div className="lore-panel-content">
        <p className="lore-lead">{tr(lang, `${prefix}.lead`)}</p>
        {tr(lang, `${prefix}.body`).split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <p className="lore-closing">{tr(lang, `${prefix}.closing`)}</p>
        {observatory && <div className="observatory-action">
          <a className="observatory-cta" href={NASA_OBSERVATORY_URL} target="_blank" rel="noopener noreferrer">{tr(lang, `${prefix}.action`)}</a>
          <p>{tr(lang, `${prefix}.caption`)}</p>
        </div>}
        {worldInfo && tr(lang, `${prefix}.afterword`).split(/\n\s*\n/).map((paragraph, index) => <p key={`after-${index}`}>{paragraph}</p>)}
        <footer>{tr(lang, `${prefix}.${observatory ? 'note' : 'credit'}`)}</footer>
      </div>}
      {cottage && <div className="cottage-sections">
        <section className="cottage-about">
          <span className="cottage-section-no">01</span>
          <h3>{tr(lang,cottagePanelConfig.about.titleKey)}</h3>
          <div className="cottage-about-copy">{aboutParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
        </section>
        <section className="cottage-contact">
          <div><span className="cottage-section-no">02</span>
            <h3>{tr(lang,cottagePanelConfig.contact.titleKey)}</h3>
            <p>{tr(lang,cottagePanelConfig.contact.bodyKey)}</p>
          </div>
          <div className="contact-links">{cottagePanelConfig.links.map(link => <a key={link.id} className="primary-link" href={link.href} target={link.external ? '_blank' : undefined} rel={link.external ? 'noreferrer' : undefined}>{link.label}</a>)}</div>
        </section>
      </div>}
      {controls && <ul className="controls-list">{['move','click','interact','escape'].map(k => <li key={k}><span>{k==='move'?'◆':k==='click'?'◎':k==='interact'?'E':'Esc'}</span>{tr(lang,`controls.${k}`)}</li>)}</ul>}
      {laboratory && <div className="laboratory-content">
        <p className="panel-copy">{tr(lang,laboratoryProject.descriptionKey)}</p>
        <a className="primary-link" href={laboratoryProject.href} target="_blank" rel="noreferrer">{tr(lang,'project.open')} DataLens ↗</a>
      </div>}
      {(analytics || cinema || projectLocation) && featuredProject?.href && <div className="location-panel-content">
        <p className="panel-copy">{tr(lang, featuredProject.descriptionKey)}</p>
        <a className="primary-link" href={analytics || github ? featuredProject.href : localizedHref(featuredProject.href)} target={analytics || github ? '_blank' : undefined} rel={analytics || github ? 'noreferrer' : undefined}>{tr(lang, analytics ? 'panel.analytics.action' : cinema ? 'panel.cinema.action' : github ? 'panel.github.action' : 'panel.warehouse.action')} ↗</a>
      </div>}
      {games && <div className="game-project-grid">
        <p className="panel-copy">{tr(lang, 'panel.games.body')}</p>
        <div>{gameProjects.map(id => {
          const project = projectsConfig[id];
          return <article key={id}><h3>{tr(lang, project.titleKey)}</h3><p>{tr(lang, project.descriptionKey)}</p><a href={localizedHref(project.href!)}>{tr(lang, 'project.available')} →</a></article>;
        })}</div>
      </div>}
      {projects && <div className="project-grid">
        {projectList.map((project,index)=><article className={`project-card ${project.kind==='local'?'featured':''}`} key={project.id}><span className="project-no">{String(index+1).padStart(2,'0')}</span><h3>{tr(lang,project.titleKey)}</h3><p>{tr(lang,project.descriptionKey)}</p>{project.kind==='panel'?<button className="card-action" onClick={()=>{onClose();window.dispatchEvent(new CustomEvent('portfolio:panel',{detail:project.panel}))}}>{tr(lang,'project.open')} <b>→</b></button>:<a href={project.href} target={project.kind==='external'?'_blank':undefined} rel="noreferrer" onClick={e=>{e.preventDefault();launchProject(project.id,contextFromSave(lang));}}>{tr(lang,project.kind==='local'?'project.available':'project.open')} <b>↗</b></a>}</article>)}
      </div>}
      {panel==='findings'&&<><p className="panel-copy">{tr(lang,'findings.progress').replace('{found}',String(discovered.length)).replace('{total}',String(findings.length))}</p><div className="findings-grid">{findings.map(item=><article key={item.id} className={discovered.includes(item.id)?'found':'locked'}><span>{discovered.includes(item.id)?'◆':'?'}</span><div><h3>{discovered.includes(item.id)?tr(lang,item.labelKey):tr(lang,'findings.hidden')}</h3><p>{discovered.includes(item.id)?tr(lang,item.descriptionKey??''):tr(lang,'findings.hint')}</p></div></article>)}</div></>}
      {panel === 'contact' && <div className="contact-links">{cottagePanelConfig.links.map(link => <a key={link.id} className="primary-link" href={link.href} target={link.external ? '_blank' : undefined} rel={link.external ? 'noreferrer' : undefined}>{link.label}</a>)}</div>}
    </section>
  </div>;
}
