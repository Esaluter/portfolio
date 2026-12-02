import type { Lang } from '../config/types';
import { loadSave, patchSave } from '../game/systems/saveState';

export function readSiteLanguage(search = location.search): Lang {
  const requested = new URLSearchParams(search).get('lang');
  return requested === 'ru' || requested === 'en' ? requested : (loadSave()?.language ?? 'ru');
}

export function saveSiteLanguage(language: Lang) {
  if (loadSave()?.language !== language) patchSave({ language });
  document.documentElement.lang = language;
}
