import { siteBase } from '../config/sitePaths';

const counterId = 114896452;
const scriptUrl = `https://mc.yandex.ru/metrika/tag.js?id=${counterId}`;
const consentKey = 'portfolio-analytics-consent-v1';
const productionOrigin = 'https://esaluter.github.io';

type Consent = 'granted' | 'denied' | null;
type Page = { kind: 'catalog' | 'world' } | { kind: 'project'; id: string };
type Goals = {
  project_open: { project_id: string };
  project_external_click: { project_id: string };
  world_enter: undefined;
  language_change: { language: 'RU' | 'EN' };
  filter_apply: { filter_type: 'featured' | 'type' | 'tag' | 'reset'; filter_value: string };
  project_link_copy: { project_id: string };
  gallery_open: { project_id: string };
};
type Ym = ((id: number, method: string, ...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
type MetricaWindow = Window & { ym?: Ym };

export function isAnalyticsEnabled(production: boolean, mode: string, address: Pick<Location, 'origin' | 'pathname'>) {
  return production && mode === 'production' && address.origin === productionOrigin
    && ['', 'index.html', 'open-world/', 'open-world/index.html'].some(path => address.pathname === siteBase + path);
}

function readConsent(value: string | null): Consent {
  return value === 'granted' || value === 'denied' ? value : null;
}

function referrerOrigin(referrer: string) {
  try {
    const url = new URL(referrer);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin + '/';
  } catch { /* No usable referrer. */ }
  return '';
}

export function createAnalytics(browser: MetricaWindow, enabled: boolean) {
  const listeners = new Set<() => void>();
  let consent: Consent = null;
  try { consent = readConsent(browser.localStorage.getItem(consentKey)); } catch { /* Storage is optional. */ }
  let page: Page | undefined;
  let previousUrl = '';
  let script: HTMLScriptElement | undefined;
  let initialized = false;
  let loaded = false;
  let failed = false;
  let pending: [string, ...unknown[]][] = [];

  function call(method: string, ...args: unknown[]) {
    try { browser.ym?.(counterId, method, ...args); } catch { /* Analytics must never interrupt the site. */ }
  }

  function send(method: string, ...args: unknown[]) {
    if (initialized) call(method, ...args);
    else if (script && !failed && pending.length < 100) pending.push([method, ...args]);
  }

  function goal<K extends keyof Goals>(name: K, ...args: Goals[K] extends undefined ? [] : [Goals[K]]) {
    if (enabled && consent === 'granted') send('reachGoal', name, ...args);
  }

  function pageUrl(current: Page) {
    const url = new URL(siteBase + (current.kind === 'world' ? 'open-world/' : ''), productionOrigin);
    if (current.kind === 'project') url.searchParams.set('project', current.id);
    return url.href;
  }

  function recordPage() {
    if (!page || !enabled || consent !== 'granted') return;
    const url = pageUrl(page);
    if (url === previousUrl) return;
    send('hit', url, { referer: previousUrl || referrerOrigin(browser.document.referrer) });
    previousUrl = url;
    if (page.kind === 'project') goal('project_open', { project_id: page.id });
    if (page.kind === 'world') goal('world_enter');
  }

  function start() {
    if (!enabled || consent !== 'granted' || !page || initialized) return;
    function initialize() {
      if (consent !== 'granted' || !page || initialized) return;
      initialized = true;
      call('init', {
        ssr: true, defer: true, webvisor: true, clickmap: true, trackLinks: true,
        accurateTrackBounce: true, disableYtm: true, sendTitle: false,
        referrer: referrerOrigin(browser.document.referrer), url: pageUrl(page),
      });
      for (const [method, ...args] of pending) call(method, ...args);
      pending = [];
    }

    if (loaded) {
      initialize();
    } else if (!script) {
      // Queue entry point from the official tag snippet; init waits for script load and current consent.
      if (!browser.ym) {
        const queue: Ym = (id, method, ...args) => { (queue.a ??= []).push([id, method, ...args]); };
        queue.l = Date.now();
        browser.ym = queue;
      }
      const tag = browser.document.createElement('script');
      script = tag;
      tag.async = true;
      tag.referrerPolicy = 'origin';
      tag.src = scriptUrl;
      tag.onload = () => {
        if (script !== tag) return;
        loaded = true;
        initialize();
      };
      tag.onerror = () => { failed = true; pending = []; };
      browser.document.head.append(tag);
    }
  }

  function applyConsent(next: Consent) {
    if (consent === next) return;
    consent = next;
    if (next === 'granted') {
      start();
      recordPage();
    } else {
      pending = [];
      failed = false;
      previousUrl = '';
      if (initialized) call('destruct');
      initialized = false;
      if (!loaded && script) {
        script.onload = script.onerror = null;
        script.remove();
        script = undefined;
      }
    }
    listeners.forEach(listener => listener());
  }

  browser.addEventListener('storage', event => {
    if (event.key === consentKey || event.key === null) applyConsent(readConsent(event.newValue));
  });
  browser.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { applyConsent(readConsent(browser.localStorage.getItem(consentKey))); } catch { /* Storage is optional. */ }
  });

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getConsent: () => consent,
    setConsent(next: Exclude<Consent, null>) {
      try { browser.localStorage.setItem(consentKey, next); } catch { /* Keep the choice for this page. */ }
      applyConsent(next);
    },
    view(next: Page) {
      page = next;
      start();
      recordPage();
    },
    goal,
  };
}

export const analytics = createAnalytics(window, isAnalyticsEnabled(import.meta.env.PROD, import.meta.env.MODE, location));
