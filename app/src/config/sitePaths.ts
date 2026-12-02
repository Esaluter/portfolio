export const siteBase = import.meta.env.BASE_URL;
export const openWorldPath = `${siteBase}open-world/`;

// Static applications link back to the original entry with these IDs.
const localReturnIds = new Set(['snake', 'warehouse', 'uselessBox', 'cinema', 'hunters', 'moneyButton']);

export function getLegacyWorldReturn(search: string, hash = '') {
  const project = new URLSearchParams(search).get('returnFrom');
  return project && localReturnIds.has(project) ? `${openWorldPath}${search}${hash}` : null;
}
