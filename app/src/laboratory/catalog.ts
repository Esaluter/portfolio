import { siteBase } from '../config/sitePaths';
import type { Lang } from '../config/types';

export type Localized = Partial<Record<Lang, string>>;
type ProjectImage = { src: string; alt?: Localized };
type ProjectLink = { label: Localized; href: string };
export const projectTypes = ['professional', 'personal'] as const;
export const projectSorts = ['recommended', 'newest', 'oldest', 'name'] as const;
const illustrations = ['analytics', 'ai', 'automation', 'api', 'development', 'generic'] as const;
type Illustration = (typeof illustrations)[number];
export type Project = {
  id: string;
  published: boolean;
  featured: boolean;
  order: number;
  projectType?: (typeof projectTypes)[number];
  date?: string;
  illustration?: Illustration;
  title: Localized;
  summary: Localized;
  description?: Localized;
  tags: string[];
  technologies?: string[];
  images?: ProjectImage[];
  links?: ProjectLink[];
};

export const localize = (value: Localized | undefined, lang: Lang) => value?.[lang] || value?.[lang === 'ru' ? 'en' : 'ru'] || '';
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imagePath = /^images\/projects\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|png|jpe?g)$/i;
const localPath = /^(?:[\w-]+\/)+(?:[\w-]+\.html)?$/;

function option<T extends string>(values: readonly T[], value: unknown) {
  return values.find(item => item === value);
}

function projectDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value) ? value : undefined;
}

export function projectCoverSources(project: Project) {
  const images: { src: string; alt?: Localized; illustration?: boolean }[] = [];
  if (project.images?.[0]) images.push(project.images[0]);
  for (const name of new Set([project.illustration ?? 'generic', 'generic'])) {
    images.push({ src: `images/projects/illustrations/cover_${name}.webp`, illustration: true });
  }
  return images;
}

export function projectPermalink(origin: string, projectId: string) {
  const url = new URL(siteBase, origin);
  url.searchParams.set('project', projectId);
  return url.href;
}

function recommended(a: Project, b: Project) {
  return Number(b.featured) - Number(a.featured) || a.order - b.order || a.id.localeCompare(b.id, 'en');
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function localized(value: unknown): value is Localized {
  return record(value) && ['ru', 'en'].every(lang => value[lang] === undefined || typeof value[lang] === 'string')
    && Boolean(localize(value as Localized, 'ru').trim());
}

export function projectHref(href: string) {
  if (localPath.test(href)) return siteBase + href;
  try {
    const url = new URL(href);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* malformed URL */ }
  return null;
}

export function projectLinkHref(href: string, lang: Lang) {
  const safe = projectHref(href);
  return safe && localPath.test(href) ? `${safe}?lang=${lang}` : safe;
}

export function readProjects(payload: unknown): Project[] {
  if (!Array.isArray(payload)) throw new Error('Expected an array of projects.');
  const ids = new Set<string>();
  const projects: Project[] = [];
  for (const item of payload) {
    if (!record(item) || typeof item.id !== 'string' || !slug.test(item.id) || ids.has(item.id)
      || typeof item.published !== 'boolean' || typeof item.featured !== 'boolean'
      || typeof item.order !== 'number' || !Number.isFinite(item.order)
      || !localized(item.title) || !localized(item.summary)
      || !Array.isArray(item.tags) || !item.tags.every(tag => typeof tag === 'string' && slug.test(tag))) {
      throw new Error('Invalid project or duplicate project ID.');
    }
    ids.add(item.id);
    if (!item.published) continue;
    const images = Array.isArray(item.images) ? item.images.filter((image): image is ProjectImage =>
      record(image) && typeof image.src === 'string' && imagePath.test(image.src)
      && (image.alt === undefined || localized(image.alt))) : [];
    const links = Array.isArray(item.links) ? item.links.filter((link): link is ProjectLink =>
      record(link) && localized(link.label) && typeof link.href === 'string' && !!projectHref(link.href)) : [];
    projects.push({
      id: item.id, published: item.published, featured: item.featured, order: item.order,
      projectType: option(projectTypes, item.projectType),
      date: projectDate(item.date),
      illustration: option(illustrations, item.illustration),
      title: item.title, summary: item.summary,
      description: localized(item.description) ? item.description : undefined,
      tags: [...new Set<string>(item.tags)], images, links,
      technologies: Array.isArray(item.technologies) ? item.technologies.filter((tech): tech is string =>
        typeof tech === 'string' && !!tech.trim()) : [],
    });
  }
  return projects.sort(recommended);
}

export function catalogState(search: string, projects: Project[], lang: Lang = 'ru') {
  const params = new URLSearchParams(search);
  const tags = [...new Set(projects.flatMap(project => project.tags))].sort();
  const requestedTag = params.get('tag') ?? '';
  const tag = tags.includes(requestedTag) ? requestedTag : '';
  const featured = params.get('featured') === 'true';
  const type = option(projectTypes, params.get('type')) ?? '';
  const sort = option(projectSorts, params.get('sort')) ?? 'recommended';
  const visible = projects.filter(project => (!featured || project.featured)
    && (!tag || project.tags.includes(tag)) && (!type || project.projectType === type));
  visible.sort((a, b) => {
    if (sort === 'name') return localize(a.title, lang).localeCompare(localize(b.title, lang), lang) || recommended(a, b);
    if (sort === 'recommended') return recommended(a, b);
    if (!a.date || !b.date) return Number(!a.date) - Number(!b.date) || recommended(a, b);
    const dateOrder = a.date.localeCompare(b.date, 'en');
    return (sort === 'oldest' ? dateOrder : -dateOrder) || recommended(a, b);
  });
  return {
    tags, tag, featured, type, sort, visible,
    selected: projects.find(project => project.id === params.get('project')),
  };
}
