import { quickNavigationDestinations, type Lang, type QuickNavigationDestination } from '../config';
import { translate as tr } from '../i18n/translations';

export function QuickNavigationPanel({ lang, destinations = quickNavigationDestinations, onTravel, onClose, analyticsSettings }: {
  lang: Lang;
  destinations?: readonly QuickNavigationDestination[];
  onTravel: (destination: QuickNavigationDestination) => void;
  onClose: () => void;
  analyticsSettings?: { label: string; open: () => void };
}) {
  return <aside className="quick-navigation" aria-label={tr(lang, 'quick.title')}>
    <header><div><p className="eyebrow">{tr(lang, 'quick.kicker')}</p><h2>{tr(lang, 'quick.title')}</h2></div><button onClick={onClose} aria-label={tr(lang, 'quick.close')}>×</button></header>
    <p>{tr(lang, 'quick.body')}</p>
    <nav>{destinations.map((destination, index) => <button
      key={destination.id}
      className={destination.id === 'start' ? 'start' : ''}
      onClick={() => onTravel(destination)}
    ><span>{destination.icon}</span><b>{tr(lang, destination.labelKey)}</b><small>{String(index + 1).padStart(2, '0')}</small></button>)}
      {analyticsSettings && <button type="button" aria-haspopup="dialog" onClick={analyticsSettings.open}>
        <span aria-hidden="true">ⓘ</span><b>{analyticsSettings.label}</b>
      </button>}
    </nav>
  </aside>;
}
