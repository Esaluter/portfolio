import { useId, useRef, useSyncExternalStore } from 'react';
import type { Lang } from '../config/types';
import { analytics } from './metrica';
import './privacy.css';

const copy = {
  ru: {
    title: 'Конфиденциальность и аналитика',
    notice: 'Разрешить Яндекс Метрику, включая запись взаимодействий Вебвизором?',
    settings: 'Настройки аналитики',
    accept: 'Разрешить',
    deny: 'Отказаться',
    off: 'Отключить аналитику',
    close: 'Закрыть',
    purpose: 'С вашего согласия портфолио использует Яндекс Метрику для анализа посещаемости и удобства сайта. Метрика учитывает просмотры, клики, переходы по ссылкам и действия в каталоге. Вебвизор может записывать взаимодействия с интерфейсом.',
    data: 'В параметры событий передаются только идентификаторы проектов, язык и значения фильтров. При работе сервиса Яндекс может получать технические данные браузера и использовать файлы cookie.',
    choice: 'Выбор сохраняется в браузере. Его можно изменить здесь в любое время. Отказ отключает дальнейшее отслеживание, сайт остаётся доступным.',
    provider: 'Политика конфиденциальности Яндекса',
  },
  en: {
    title: 'Privacy and analytics',
    notice: 'Allow Yandex Metrica analytics, including Session Replay?',
    settings: 'Analytics settings',
    accept: 'Allow',
    deny: 'Decline',
    off: 'Turn off analytics',
    close: 'Close',
    purpose: 'With your consent, this portfolio uses Yandex Metrica to understand traffic and improve the site. Metrica measures page views, clicks, link visits and catalogue actions. Session Replay may record interactions with the interface.',
    data: 'Event parameters carry only project IDs, language and filter values. Yandex may receive technical browser data and use cookies to provide analytics.',
    choice: 'Your choice is saved in this browser. You can change it here at any time. Declining stops further tracking and the site remains available.',
    provider: 'Yandex privacy policy',
  },
};

export function AnalyticsPrivacy({ lang, embedded = false }: { lang: Lang; embedded?: boolean }) {
  const words = copy[lang];
  const consent = useSyncExternalStore(analytics.subscribe, analytics.getConsent, () => null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  function choose(value: 'granted' | 'denied') {
    analytics.setConsent(value);
    dialog.current?.close();
  }

  return <div className={embedded ? 'analytics-privacy analytics-privacy-inline' : 'analytics-privacy analytics-privacy-corner'}>
    {!embedded && consent === null && <aside className="analytics-notice" aria-label={words.title}>
      <p>{words.notice}</p>
      <div className="analytics-actions">
        <button type="button" onClick={() => choose('granted')}>{words.accept}</button>
        <button type="button" onClick={() => choose('denied')}>{words.deny}</button>
      </div>
    </aside>}
    <button className="analytics-settings" type="button" onClick={() => dialog.current?.showModal()}>{words.settings}</button>
    <dialog ref={dialog} className="analytics-policy" aria-labelledby={title} onKeyDown={event => event.stopPropagation()}
      onCancel={event => event.stopPropagation()}>
      <h2 id={title}>{words.title}</h2>
      <p>{words.purpose}</p>
      <p>{words.data}</p>
      <p>{words.choice}</p>
      <p><a href={lang === 'ru' ? 'https://yandex.ru/legal/confidential/' : 'https://yandex.com/legal/confidential/'} target="_blank" rel="noopener noreferrer">{words.provider} ↗</a></p>
      <div className="analytics-actions">
        {consent !== 'granted' && <button type="button" onClick={() => choose('granted')}>{words.accept}</button>}
        {consent !== 'denied' && <button type="button" onClick={() => choose('denied')}>{consent === 'granted' ? words.off : words.deny}</button>}
        <button type="button" onClick={() => dialog.current?.close()}>{words.close}</button>
      </div>
    </dialog>
  </div>;
}
