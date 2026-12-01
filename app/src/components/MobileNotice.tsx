import { useEffect, useState } from 'react';
import type { Lang } from '../config';
import { translate as tr } from '../i18n/translations';

const KEY = 'portfolio-v2-mobile-notice-dismissed';

function wasDismissed() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function MobileNotice({ lang }: { lang: Lang }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (wasDismissed()) return;
    const media = matchMedia('(max-width: 760px), (pointer: coarse)');
    const update = () => setVisible(media.matches && !wasDismissed());
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  if (!visible) return null;
  const close = () => {
    try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    setVisible(false);
  };
  return <aside className="mobile-recommendation" role="status"><span>⌁</span><p>{tr(lang, 'mobile.recommend')}</p><button onClick={close} aria-label={tr(lang, 'mobile.close')}>×</button></aside>;
}
