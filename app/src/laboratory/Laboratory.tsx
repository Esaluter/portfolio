import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { AnalyticsPrivacy } from '../analytics/AnalyticsPrivacy';
import { analytics } from '../analytics/metrica';
import { cottagePanelConfig } from '../config/cottagePanel.config';
import { openWorldPath, siteBase } from '../config/sitePaths';
import type { Lang } from '../config/types';
import { readSiteLanguage, saveSiteLanguage } from '../i18n/siteLanguage';
import { catalogState, localize, projectCoverSources, projectLinkHref, projectPermalink, projectSorts, projectTypes, type Project } from './catalog';

const copy = {
  ru: {
    author: 'Маркин Евгений', brand: 'Маркин Евгений | Портфолио', title: 'Портфолио проектов', world: 'Открытый мир',
    intro: 'Меня зовут Евгений. Здесь представлены мои профессиональные и личные проекты в области аналитики, автоматизации, искусственного интеллекта и разработки цифровых решений. Часть из них создана для решения бизнес-задач, другие — результат самостоятельных исследований, экспериментов и интереса к технологиям.',
    meta: 'Профессиональные и личные проекты Евгения Маркина в области аналитики, автоматизации, искусственного интеллекта и разработки цифровых решений.',
    cv: 'Резюме', language: 'Язык', navigation: 'Навигация',
    catalog: 'Проекты', filters: 'Фильтры проектов', all: 'Все проекты', featured: 'Ключевые проекты',
    tag: 'Тег', allTags: 'Все теги', reset: 'Сбросить фильтры', found: 'Найдено',
    loading: 'Загружаем проекты…', error: 'Не удалось загрузить каталог.', retry: 'Повторить',
    empty: 'По этим фильтрам ничего не найдено.', close: 'Закрыть', details: 'Подробнее',
    noImage: 'Скриншот недоступен', zoom: 'Увеличить скриншот', unzoom: 'Вернуться к описанию',
    previous: 'Предыдущий скриншот', next: 'Следующий скриншот', gallery: 'Галерея',
    type: 'Тип проекта', allTypes: 'Все типы', types: { professional: 'Профессиональные', personal: 'Личные' },
    projectTypes: { professional: 'Профессиональный', personal: 'Личный' },
    sort: 'Сортировка', sorts: { recommended: 'Рекомендуемые', newest: 'Сначала новые', oldest: 'Сначала старые', name: 'По названию' },
    illustration: 'Иллюстрация', copyLink: 'Скопировать ссылку', copied: 'Ссылка скопирована.',
    copyError: 'Не удалось скопировать ссылку. Скопируйте её вручную.',
    footerAuthor: 'Маркин Е.',
  },
  en: {
    author: 'Evgeny Markin', brand: 'Evgeny Markin | Portfolio', title: 'Project Portfolio', world: 'Open World',
    intro: 'My name is Evgeny. This portfolio showcases my professional and personal projects in analytics, automation, artificial intelligence, and digital solution development. Some were created to address business needs, while others are the result of independent research, experimentation, and curiosity about technology.',
    meta: 'Professional and personal projects by Evgeny Markin in analytics, automation, artificial intelligence, and digital solution development.',
    cv: 'Resume', language: 'Language', navigation: 'Navigation',
    catalog: 'Projects', filters: 'Project filters', all: 'All projects', featured: 'Featured',
    tag: 'Tag', allTags: 'All tags', reset: 'Reset filters', found: 'Found',
    loading: 'Loading projects…', error: 'The catalog could not be loaded.', retry: 'Try again',
    empty: 'No projects match these filters.', close: 'Close', details: 'View project',
    noImage: 'Screenshot unavailable', zoom: 'Enlarge screenshot', unzoom: 'Back to description',
    previous: 'Previous screenshot', next: 'Next screenshot', gallery: 'Gallery',
    type: 'Project type', allTypes: 'All types', types: { professional: 'Professional', personal: 'Personal' },
    projectTypes: { professional: 'Professional', personal: 'Personal' },
    sort: 'Sort by', sorts: { recommended: 'Recommended', newest: 'Newest first', oldest: 'Oldest first', name: 'By name' },
    illustration: 'Illustration', copyLink: 'Copy link', copied: 'Link copied.',
    copyError: 'Could not copy the link. You can copy it manually.',
    footerAuthor: 'Evgeny Markin',
  },
};
const tagLabels: Record<string, [string, string]> = {
  ai: ['Искусственный интеллект', 'AI'], api: ['API', 'API'], analytics: ['Аналитика', 'Analytics'], automation: ['Автоматизация', 'Automation'],
  creative: ['Творчество', 'Creative'], experiments: ['Эксперименты', 'Experiments'],
  games: ['Игры', 'Games'], web: ['Веб', 'Web'],
};
const tagText = (tag: string, lang: Lang) => tagLabels[tag]?.[lang === 'ru' ? 0 : 1] ?? tag.replaceAll('-', ' ');
const emptyProjects: Project[] = [];
const contact = cottagePanelConfig.links;
const github = 'https://github.com/Esaluter';

function NewTabLink(props: ComponentProps<'a'>) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}

function Cover({ project, lang, eager = false }: { project: Project; lang: Lang; eager?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const source = projectCoverSources(project)[attempt];
  return source ? <>
    <img key={source.src} src={siteBase + source.src} alt={localize(source.alt, lang)} decoding="async"
      loading={eager ? 'eager' : 'lazy'} onError={() => setAttempt(attempt + 1)} />
    {source.illustration && <span className="illustration-label">{copy[lang].illustration}</span>}
  </> : <span className="picture-placeholder">{copy[lang].noImage}</span>;
}

function Tags({ project, lang }: { project: Project; lang: Lang }) {
  return <ul className="tags">{project.tags.map(tag => <li key={tag}><span>{tagText(tag, lang)}</span></li>)}</ul>;
}

function ProjectDetails({ project, lang, close }: { project: Project; lang: Lang; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const zoomButton = useRef<HTMLButtonElement>(null);
  const unzoomButton = useRef<HTMLButtonElement>(null);
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [failedScreens, setFailedScreens] = useState<string[]>([]);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const permalink = projectPermalink(location.origin, project.id);
  const words = copy[lang];
  const images = (project.images ?? []).filter(item => !failedScreens.includes(item.src));
  const current = Math.min(slide, images.length - 1);
  const image = images[current];
  const zoomed = zoom && !!image;
  const caption = localize(image?.alt, lang) || localize(project.title, lang);
  const screenshot = image && <img key={image.src} src={siteBase + image.src} alt={caption} decoding="async"
    onError={() => {
      setFailedScreens(previous => [...previous, image.src]);
      if (images.length === 1) {
        setZoom(false);
        closeButton.current?.focus();
      }
    }} />;

  useEffect(() => {
    dialog.current?.showModal();
    closeButton.current?.focus();
  }, []);

  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(permalink);
      setCopyState('copied');
      analytics.goal('project_link_copy', { project_id: project.id });
    } catch {
      setCopyState('error');
    }
  }

  function exitZoom() {
    setZoom(false);
    requestAnimationFrame(() => zoomButton.current?.focus());
  }

  function enterZoom() {
    setZoom(true);
    analytics.goal('gallery_open', { project_id: project.id });
    requestAnimationFrame(() => unzoomButton.current?.focus());
  }

  return <dialog ref={dialog} className={`project-dialog${zoomed ? ' zoomed' : ''}`} aria-labelledby="project-title"
    onCancel={event => { event.preventDefault(); if (zoomed) exitZoom(); else close(); }}>
    <header className="dialog-head">
      <h2 id="project-title">{localize(project.title, lang)}</h2>
      <button ref={closeButton} type="button" onClick={close} aria-label={words.close}>
        <span className="dialog-close-label">{words.close} </span>×
      </button>
    </header>
    <div className="dialog-body">
      {!image && <div className="project-cover detail-cover"><Cover project={{ ...project, images: [] }} lang={lang} eager /></div>}
      {image && <figure aria-label={words.gallery}>
        {zoomed
          ? <div className="gallery-picture">{screenshot}</div>
          : <button ref={zoomButton} type="button" className="gallery-picture" aria-label={words.zoom} onClick={enterZoom}>
            {screenshot}
          </button>}
        <figcaption><span>{caption}</span>
          <div className="gallery-controls">
            {images.length > 1 && <>
              <button type="button" aria-label={words.previous} onClick={() => setSlide((current + images.length - 1) % images.length)}>←</button>
              <span aria-live="polite">{current + 1} / {images.length}</span>
              <button type="button" aria-label={words.next} onClick={() => setSlide((current + 1) % images.length)}>→</button>
            </>}
            {zoomed && <button ref={unzoomButton} type="button" onClick={exitZoom}>{words.unzoom}</button>}
          </div>
        </figcaption>
      </figure>}
      {!zoomed && <>
        {project.projectType && <p className="project-type">{words.projectTypes[project.projectType]}</p>}
        <p className="dialog-summary">{localize(project.summary, lang)}</p>
        {project.description && <p className="description">{localize(project.description, lang)}</p>}
        <Tags project={project} lang={lang} />
        {!!project.technologies?.length && <p className="technologies">{project.technologies.join(' · ')}</p>}
        <div className="project-links">
          {project.links?.map((link, index) => {
            const href = projectLinkHref(link.href, lang)!;
            const track = () => {
              if (new URL(href, location.origin).origin !== location.origin) {
                analytics.goal('project_external_click', { project_id: project.id });
              }
            };
            return <NewTabLink key={index} href={href} onClick={track} onAuxClick={event => { if (event.button === 1) track(); }}>{localize(link.label, lang)} ↗</NewTabLink>;
          })}
          <button type="button" onClick={copyLink}>{words.copyLink}</button>
        </div>
        <span className="copy-status" role="status">{copyState === 'copied' ? words.copied : copyState === 'error' ? words.copyError : ''}</span>
      </>}
      {copyState === 'error' && !zoomed && <input className="permalink ym-disable-keys ym-hide-content" aria-label={words.copyLink} value={permalink} readOnly onFocus={event => event.currentTarget.select()} />}
    </div>
  </dialog>;
}

export function Laboratory({ status, projects = emptyProjects }: { status: 'loading' | 'ready' | 'error'; projects?: Project[] }) {
  const [lang, setLang] = useState<Lang>(readSiteLanguage);
  const [search, setSearch] = useState(location.search);
  const origin = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { tags, tag, featured, type, sort, selected, visible } = catalogState(search, projects, lang);
  const words = copy[lang];
  const selectedId = selected?.id;

  useEffect(() => {
    if (status !== 'loading') analytics.view(selectedId ? { kind: 'project', id: selectedId } : { kind: 'catalog' });
  }, [status, selectedId]);

  useEffect(() => {
    const onPop = () => { setSearch(location.search); setLang(readSiteLanguage()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    saveSiteLanguage(lang);
    document.title = `${words.author} — ${words.title}`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', words.meta);
  }, [lang, words]);

  useEffect(() => {
    if (!selected) return;
    const fallback = heading.current;
    return () => {
      requestAnimationFrame(() => {
        if (document.querySelector('dialog[open]')) return;
        (origin.current?.isConnected ? origin.current : fallback)?.focus();
      });
    };
  }, [selected]);

  function changeParams(values: Record<string, string>, mode: 'push' | 'replace' = 'push', state: unknown = null) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href === location.href) return false;
    if (mode === 'replace') history.replaceState(state, '', url);
    else history.pushState(state, '', url);
    setSearch(url.search);
    return true;
  }

  function applyFilter(type: 'featured' | 'type' | 'tag', value: string) {
    if (changeParams({ [type]: value })) analytics.goal('filter_apply', { filter_type: type, filter_value: value || 'all' });
  }

  function closeProject() {
    if (history.state?.laboratoryProject) history.back();
    else changeParams({ project: '' }, 'replace');
  }

  return <>
    <header className="site-header">
      <div className="frame header-row">
        <span className="brand">{words.brand}</span>
        <nav aria-label={words.navigation}>
          <NewTabLink href={contact[1].href}>Telegram</NewTabLink>
          <NewTabLink href={github}>GitHub</NewTabLink>
          <NewTabLink href={contact[2].href}>{words.cv}</NewTabLink>
        </nav>
        <NewTabLink className="world-link" href={`${openWorldPath}?lang=${lang}`}>{words.world} ↗</NewTabLink>
        <div className="language" role="group" aria-label={words.language}>
          {(['ru', 'en'] as const).map(value => <button key={value} type="button" lang={value} aria-pressed={lang === value}
            onClick={() => {
              if (value !== lang) analytics.goal('language_change', { language: value === 'ru' ? 'RU' : 'EN' });
              setLang(value);
              changeParams({ lang: value }, 'replace', history.state);
            }}>{value.toUpperCase()}</button>)}
        </div>
      </div>
    </header>
    <main className="frame">
      <section className="intro" aria-labelledby="lab-title">
        <h1 id="lab-title">{words.title}</h1>
        <p>{words.intro}</p>
      </section>
      <section className="catalog" aria-labelledby="catalog-title">
        <div className="catalog-head"><h2 id="catalog-title" tabIndex={-1} ref={heading}>{words.catalog}</h2>
          {status === 'ready' && <output aria-live="polite">{words.found} <strong>{visible.length}</strong></output>}
        </div>
        {status === 'ready' && <>
          <div className="filters" role="group" aria-label={words.filters}>
            <div className="segmented">
              <button type="button" aria-pressed={!featured} onClick={() => applyFilter('featured', '')}>{words.all}</button>
              <button type="button" aria-pressed={featured} onClick={() => applyFilter('featured', 'true')}>☆ {words.featured}</button>
            </div>
            <select aria-label={words.type} value={type} onChange={event => applyFilter('type', event.target.value)}>
              <option value="">{words.allTypes}</option>
              {projectTypes.map(item => <option key={item} value={item}>{words.types[item]}</option>)}
            </select>
            <select aria-label={words.tag} value={tag} onChange={event => applyFilter('tag', event.target.value)}>
              <option value="">{words.allTags}</option>
              {tags.map(item => <option key={item} value={item}>{tagText(item, lang)}</option>)}
            </select>
            <select aria-label={words.sort} value={sort} onChange={event => changeParams({ sort: event.target.value === 'recommended' ? '' : event.target.value })}>
              {projectSorts.map(item => <option key={item} value={item}>{words.sorts[item]}</option>)}
            </select>
            {(featured || tag || type || sort !== 'recommended') && <button type="button" onClick={() => {
              if (changeParams({ featured: '', tag: '', type: '', sort: '' })) {
                analytics.goal('filter_apply', { filter_type: 'reset', filter_value: 'all' });
              }
            }}>{words.reset}</button>}
          </div>
          {visible.length === 0 ? <p className="status">{words.empty}</p> : <div className="project-grid">
            {visible.map((project, index) => <article className="project-card" key={project.id}>
              <div className="project-cover">
                <Cover project={project} lang={lang} eager={index === 0} />
                {project.featured && <span className="star" aria-label={words.featured} role="img">★</span>}
              </div>
              <div className="project-content">
                <h3>{localize(project.title, lang)}</h3>
                {project.projectType && <p className="project-type project-type-badge" data-type={project.projectType}>{words.projectTypes[project.projectType]}</p>}
                <p>{localize(project.summary, lang)}</p>
                <Tags project={project} lang={lang} />
                {!!project.technologies?.length && <p className="technologies">{project.technologies.join(' · ')}</p>}
                <button type="button" className="project-open" aria-label={`${words.details} · ${localize(project.title, lang)}`}
                  onClick={event => {
                    origin.current = event.currentTarget;
                    changeParams({ project: project.id }, 'push', { laboratoryProject: true });
                  }}>{words.details} <span aria-hidden="true">↗</span></button>
              </div>
            </article>)}
          </div>}
        </>}
        {status === 'loading' && <p className="status" role="status">{words.loading}</p>}
        {status === 'error' && <p className="status" role="alert">{words.error} <button type="button" onClick={() => location.reload()}>{words.retry}</button></p>}
      </section>
    </main>
    <AnalyticsPrivacy lang={lang} renderControl={({ open, label, dialogId }) => <footer className="site-footer">
      <div className="frame footer-row">
        <span>© {words.footerAuthor} | {new Date().getFullYear()}</span>
        <nav aria-label={words.navigation}>
          <NewTabLink href={contact[1].href}>Telegram</NewTabLink>
          <NewTabLink href={github}>GitHub</NewTabLink>
          <a href={`#${dialogId}`} aria-haspopup="dialog" onClick={event => {
            event.preventDefault();
            open();
          }}>{label}</a>
        </nav>
      </div>
    </footer>} />
    {selected && <ProjectDetails key={selected.id} project={selected} lang={lang} close={closeProject} />}
  </>;
}
