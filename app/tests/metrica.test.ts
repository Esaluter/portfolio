import { createAnalytics, isAnalyticsEnabled } from '../src/analytics/metrica';

const counter = 114896452;
const consentKey = 'portfolio-analytics-consent-v1';
const route = (pathname: string, origin = 'https://esaluter.github.io') => ({ origin, pathname });

function setup(enabled = true, persisted?: 'granted' | 'denied') {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const browser = frame.contentWindow! as Window & { ym?: ReturnType<typeof vi.fn> };
  if (persisted) browser.localStorage.setItem(consentKey, persisted);
  const service = createAnalytics(browser, enabled);
  const commands = vi.fn();
  const tags = () => Array.from(browser.document.querySelectorAll<HTMLScriptElement>('script[src*="mc.yandex.ru"]'));
  const load = () => {
    browser.ym = commands;
    tags()[0].dispatchEvent(new Event('load'));
  };
  return { service, browser, commands, tags, load };
}

afterEach(() => {
  document.body.replaceChildren();
  localStorage.removeItem(consentKey);
});

it('limits tracking to the two production entry points', () => {
  expect(isAnalyticsEnabled(true, 'production', route('/portfolio/'))).toBe(true);
  expect(isAnalyticsEnabled(true, 'production', route('/portfolio/open-world/index.html'))).toBe(true);
  expect(isAnalyticsEnabled(false, 'development', route('/portfolio/'))).toBe(false);
  expect(isAnalyticsEnabled(true, 'test', route('/portfolio/'))).toBe(false);
  expect(isAnalyticsEnabled(true, 'production', route('/portfolio/', 'http://localhost:4173'))).toBe(false);
  expect(isAnalyticsEnabled(true, 'production', route('/portfolio/cinema/'))).toBe(false);
});

it('loads no tracker before consent, after a refusal, or on a disabled origin even with stored consent', () => {
  const first = setup();
  first.service.view({ kind: 'catalog' });
  first.service.goal('language_change', { language: 'EN' });
  expect(first.tags()).toHaveLength(0);
  first.service.setConsent('denied');
  first.service.view({ kind: 'project', id: 'snake' });
  expect(first.tags()).toHaveLength(0);
  const refused = setup(true, 'denied');
  refused.service.view({ kind: 'world' });
  expect(refused.tags()).toHaveLength(0);
  const disabled = setup(false, 'granted');
  disabled.service.view({ kind: 'world' });
  expect(disabled.tags()).toHaveLength(0);
  expect(disabled.browser.ym).toBeUndefined();
});

it('initializes once and sends explicit canonical hits and goals for a deep link and SPA navigation', () => {
  const { service, commands, tags, load } = setup();
  service.view({ kind: 'project', id: 'snake' });
  service.setConsent('granted');
  service.view({ kind: 'project', id: 'snake' });
  expect(tags()).toHaveLength(1);
  expect(tags()[0].async).toBe(true);
  load();
  service.view({ kind: 'project', id: 'snake' });
  service.goal('language_change', { language: 'EN' });
  service.goal('filter_apply', { filter_type: 'tag', filter_value: 'games' });
  service.view({ kind: 'catalog' });
  service.view({ kind: 'project', id: 'snake' });
  const hits = commands.mock.calls.filter(([, command]) => command === 'hit');
  expect(hits.map(([, , url]) => new URL(url).search)).toEqual(['?project=snake', '', '?project=snake']);
  const inits = commands.mock.calls.filter(([, command]) => command === 'init');
  expect(inits).toHaveLength(1);
  expect(inits[0][2]).toMatchObject({ defer: true, webvisor: true, clickmap: true, trackLinks: true, accurateTrackBounce: true });
  expect(inits[0][2]).not.toHaveProperty('ecommerce');
  expect(commands.mock.calls.filter(([, command]) => command === 'reachGoal')).toEqual([
    [counter, 'reachGoal', 'project_open', { project_id: 'snake' }],
    [counter, 'reachGoal', 'language_change', { language: 'EN' }],
    [counter, 'reachGoal', 'filter_apply', { filter_type: 'tag', filter_value: 'games' }],
    [counter, 'reachGoal', 'project_open', { project_id: 'snake' }],
  ]);
});

it('counts a world entry once and stops an active counter on rejection from another tab', () => {
  const { service, browser, commands, load } = setup(true, 'granted');
  service.view({ kind: 'world' });
  service.view({ kind: 'world' });
  load();
  expect(commands.mock.calls.map(([, method]) => method)).toEqual(['init', 'hit', 'reachGoal']);
  expect(commands).toHaveBeenLastCalledWith(counter, 'reachGoal', 'world_enter');
  browser.dispatchEvent(new StorageEvent('storage', { key: consentKey, newValue: 'denied' }));
  expect(service.getConsent()).toBe('denied');
  expect(commands).toHaveBeenLastCalledWith(counter, 'destruct');
  service.goal('language_change', { language: 'RU' });
  expect(commands).toHaveBeenCalledTimes(4);
});

it('discards pending commands on revocation and tolerates a blocked script', () => {
  const { service, commands, tags } = setup(true, 'granted');
  service.view({ kind: 'catalog' });
  const pending = tags()[0];
  service.setConsent('denied');
  pending.dispatchEvent(new Event('load'));
  expect(tags()).toHaveLength(0);
  expect(commands).not.toHaveBeenCalled();

  service.setConsent('granted');
  tags()[0].dispatchEvent(new Event('error'));
  expect(() => service.view({ kind: 'project', id: 'snake' })).not.toThrow();
  expect(tags()).toHaveLength(1);
  expect(commands).not.toHaveBeenCalled();
});
