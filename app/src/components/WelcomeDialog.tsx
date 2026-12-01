import type { Lang } from '../config';
import { translate as tr } from '../i18n/translations';

export function WelcomeDialog({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  return <div className="welcome-backdrop" role="presentation">
    <section className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <p className="eyebrow">{tr(lang, 'welcome.kicker')}</p>
      <h1 id="welcome-title">{tr(lang, 'welcome.title')}</h1>

      <div className="welcome-lead" style={{ fontSize: '0.95rem', lineHeight: 1.6 }}>
        {tr(lang, 'welcome.body').split('\n').map((paragraph, index) => (
          <p key={index} style={{ margin: '0 0 12px' }}>
            {paragraph}
          </p>
        ))}
      </div>

      <div className="welcome-guide">
        <span><kbd>WASD</kbd>{tr(lang, 'welcome.move')}</span>
        <span><kbd>Shift</kbd>{tr(lang, 'welcome.run')}</span>
        <span><kbd>◎</kbd>{tr(lang, 'welcome.click')}</span>
        <span><kbd>M</kbd>{tr(lang, 'welcome.map')}</span>
      </div>
      <p className="welcome-note">{tr(lang, 'welcome.quick')}</p>
      <button autoFocus className="welcome-start" onClick={onClose}>{tr(lang, 'welcome.start')} <b>→</b></button>
    </section>
  </div>;
}
