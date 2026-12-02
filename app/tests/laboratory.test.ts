import seed from '../public/data/projects.json';
import { catalogState, localize, projectCoverSources, projectHref, projectPermalink, readProjects } from '../src/laboratory/catalog';
import { getLegacyWorldReturn, openWorldPath, siteBase } from '../src/config/sitePaths';
import { readSiteLanguage, saveSiteLanguage } from '../src/i18n/siteLanguage';
import { defaultSave, loadSave, writeSave } from '../src/game/systems/saveState';

const fixture = {
  id: 'sample', published: true, featured: false, order: 20,
  title: { ru: 'Образец' }, summary: { en: 'A sample' }, tags: ['new-tag'],
};

describe('Project Laboratory', () => {
  it('loads seed data and sorts by featured, order and stable ID', () => {
    const projects = readProjects(seed);
    expect(projects).toHaveLength(15);
    expect(projects.filter(project => project.featured).map(project => project.id))
      .toEqual(['real-estate-risk-monitoring', 'nasa-observatory', 'vk-event-assistant', 'open-world']);
    expect(readProjects([fixture, { ...fixture, id: 'alpha' }, { ...fixture, id: 'first', featured: true }])
      .map(project => project.id)).toEqual(['first', 'alpha', 'sample']);
  });

  it('combines filters and excludes unpublished items and their tags from deep links', () => {
    const projects = readProjects([
      fixture, { ...fixture, id: 'featured', featured: true },
      { ...fixture, id: 'other-tag', featured: true, tags: ['other'] },
      { ...fixture, id: 'hidden', published: false, tags: ['secret'] },
    ]);
    const combined = catalogState('?featured=true&tag=new-tag&project=featured', projects);
    expect(combined.visible.map(project => project.id)).toEqual(['featured']);
    expect(combined.selected?.id).toBe('featured');
    const invalid = catalogState('?featured=bad&tag=secret&project=hidden', projects);
    expect(invalid.tags).toEqual(['new-tag', 'other']);
    expect(invalid.visible).toHaveLength(3);
    expect(invalid.selected).toBeUndefined();
    expect(catalogState('?featured=true&tag=analytics', readProjects(seed)).visible.map(p => p.id)).toEqual(['real-estate-risk-monitoring']);
  });

  it('integrates bilingual records with the approved types, tags and featured split', () => {
    const projects = readProjects(seed);
    expect(catalogState('?type=professional', projects).visible.map(project => project.id).sort()).toEqual([
      'habit-productivity-tracker', 'real-estate-risk-monitoring', 'street-industrial-zone-analysis',
      'telegram-expense-bot', 'vk-event-assistant',
    ]);
    expect(catalogState('?type=personal', projects).visible).toHaveLength(10);
    expect(catalogState('?featured=true&type=professional', projects).visible).toHaveLength(2);
    expect(catalogState('?featured=true&type=personal', projects).visible).toHaveLength(2);
    for (const project of projects) {
      for (const field of [project.title, project.summary, project.description, ...(project.links ?? []).map(link => link.label)]) {
        expect(field?.ru?.trim()).toBeTruthy();
        expect(field?.en?.trim()).toBeTruthy();
      }
      expect(project.tags.every(tag => ['analytics', 'automation', 'ai', 'api', 'web', 'games', 'creative', 'experiments'].includes(tag))).toBe(true);
    }
  });

  it('uses confirmed creation dates for all projects and preserves the separate Analytics Center', () => {
    const projects = readProjects(seed);
    expect(projects.find(project => project.id === 'data-laboratory')).toBeUndefined();
    expect(projects.every(project => project.date)).toBe(true);
    const oldest = catalogState('?sort=oldest', projects).visible;
    const newest = catalogState('?sort=newest', projects).visible;
    expect(oldest[0]).toMatchObject({ id: 'analytics-center', date: '2026-02-01' });
    expect(newest[0]).toMatchObject({ id: 'vk-event-assistant', date: '2026-11-22' });
    expect(projects.find(project => project.id === 'open-world')?.date).toBe('2026-08-22');
    expect(projects.find(project => project.id === 'useless-box')?.date).toBe('2026-11-15');
    expect(oldest.map(project => project.date)).toEqual(newest.map(project => project.date).reverse());
  });

  it('handles incomplete translations and drops unsafe optional URLs', () => {
    const [project] = readProjects([{ ...fixture, images: [{ src: '../cover.png' }], links: [
      { href: 'javascript:alert(1)', label: { en: 'Invalid' } },
      { href: 'open-world/', label: { en: 'World' } },
    ] }]);
    expect(localize(project.title, 'en')).toBe('Образец');
    expect(localize(project.description, 'ru')).toBe('');
    expect(project.images).toEqual([]);
    expect(project.links).toHaveLength(1);
    expect(projectHref('open-world/')).toBe(openWorldPath);
    expect(projectHref('//untrusted.example/')).toBeNull();
    expect(projectHref('https://untrusted.example@elsewhere.example/')).toBeNull();
    expect(() => readProjects([fixture, fixture])).toThrow();
  });

  it('combines type, tag and featured filters without hiding deep-linked details', () => {
    const projects = readProjects([
      { ...fixture, id: 'work', projectType: 'professional', featured: true },
      { ...fixture, id: 'personal', projectType: 'personal', featured: true },
      { ...fixture, id: 'unknown', projectType: 'commercial', featured: true },
      { ...fixture, id: 'unfeatured', projectType: 'professional' },
    ]);
    const state = catalogState('?type=professional&tag=new-tag&featured=true&sort=newest&project=personal', projects);
    expect(state.visible.map(project => project.id)).toEqual(['work']);
    expect(state.selected?.id).toBe('personal');
    expect(catalogState('?type=invalid&sort=invalid', projects)).toMatchObject({ type: '', sort: 'recommended' });
    expect(projects.find(project => project.id === 'unknown')?.projectType).toBeUndefined();
  });

  it('sorts both date directions with undated records last, and sorts names using the active language', () => {
    const projects = readProjects([
      { ...fixture, id: 'first', date: '2026-04-01', title: { ru: 'Бета', en: 'Alpha' } },
      { ...fixture, id: 'second', date: '2026-05-01', title: { ru: 'Альфа', en: 'Beta' } },
      { ...fixture, id: 'tied', date: '2026-05-01', order: 30, title: { ru: 'Гамма', en: 'Gamma' } },
      { ...fixture, id: 'undated', date: '2026-02-30', featured: true, title: { ru: 'Дельта', en: 'Delta' } },
    ]);
    const sorted = (sort: string, lang: 'ru' | 'en' = 'ru') => catalogState('?sort=' + sort, projects, lang).visible.map(project => project.id);
    expect(sorted('recommended')).toEqual(['undated', 'first', 'second', 'tied']);
    expect(sorted('newest')).toEqual(['second', 'tied', 'first', 'undated']);
    expect(sorted('oldest')).toEqual(['first', 'second', 'tied', 'undated']);
    expect(sorted('name')).toEqual(['second', 'first', 'tied', 'undated']);
    expect(sorted('name', 'en')).toEqual(['first', 'second', 'undated', 'tied']);
  });

  it('tries the real cover, themed and generic in sequence and keeps them outside the gallery', () => {
    const real = { src: 'images/projects/sample/screen.png' };
    const [project] = readProjects([{ ...fixture, illustration: 'api', images: [real] }]);
    expect(projectCoverSources(project)).toEqual([
      real,
      { src: 'images/projects/illustrations/cover_api.webp', illustration: true },
      { src: 'images/projects/illustrations/cover_generic.webp', illustration: true },
    ]);
    expect(project.images).toEqual([real]);
    expect(projectCoverSources({ ...project, images: [], illustration: undefined })).toHaveLength(1);
    expect(projectCoverSources({ ...project, images: [], illustration: 'generic' })).toHaveLength(1);
    expect(projectPermalink('http://localhost:5173', project.id)).toBe(`http://localhost:5173${siteBase}?project=sample`);
  });

  it('routes existing local application returns to the world, keeping parameters and hash', () => {
    expect(getLegacyWorldReturn('?returnFrom=warehouse&lang=en', '#section'))
      .toBe(`${siteBase}open-world/?returnFrom=warehouse&lang=en#section`);
    expect(getLegacyWorldReturn('?returnFrom=unknown&project=sample')).toBeNull();
  });

  it('shares language with existing saves and preserves their other fields', () => {
    localStorage.clear();
    writeSave({ ...defaultSave(), language: 'en', introSeen: true, position: { x: 75, y: 86 } });
    expect(readSiteLanguage('?lang=invalid')).toBe('en');
    expect(readSiteLanguage('?lang=ru')).toBe('ru');
    saveSiteLanguage('ru');
    expect(loadSave()).toMatchObject({ language: 'ru', introSeen: true, position: { x: 75, y: 86 } });
    localStorage.clear();
  });
});
