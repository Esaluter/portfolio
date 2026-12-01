import { projectsConfig, worldConfig, type Point } from '../../config';

// Versioned separately from the long-lived portfolio save. Hotfix 016.2 must
// show the corrected crossroads once instead of restoring a pre-hotfix QA position.
const KEY = 'portfolio-v2-world-position-v2';

export function saveFoundationPosition(point: Point) {
  sessionStorage.setItem(KEY, JSON.stringify(point));
}

export function readFoundationPosition(consume = true): Point {
  const params = new URLSearchParams(window.location.search);
  const returnId = params.get('returnFrom');
  const returningFromLocalApp = Object.values(projectsConfig).some(project => project.id === returnId && project.kind === 'local');
  if (!returningFromLocalApp) return worldConfig.spawn;
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<Point> | null;
    if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return worldConfig.spawn;
    if (value.x! < worldConfig.x || value.y! < worldConfig.y || value.x! > worldConfig.maxX || value.y! > worldConfig.maxY) return worldConfig.spawn;
    return { x: value.x!, y: value.y! };
  } catch {
    return worldConfig.spawn;
  } finally {
    if (consume) {
      sessionStorage.removeItem(KEY);
      params.delete('returnFrom');
      const search = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`);
    }
  }
}
