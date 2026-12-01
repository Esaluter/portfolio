export const cottagePanelConfig = {
  about: {
    titleKey: 'panel.about.title',
    bodyKey: 'panel.about.body',
  },
  contact: {
    titleKey: 'nav.contact',
    bodyKey: 'panel.contact.body',
  },
  links: [
    { id: 'email', label: 'Email ↗', href: 'mailto:esaluter@mail.ru', external: false },
    { id: 'telegram', label: 'Telegram ↗', href: 'https://t.me/Esaluter', external: true },
    { id: 'headhunter', label: 'HeadHunter ↗', href: 'https://ekaterinburg.hh.ru/resume/ce68cd30ff0293258a0039ed1f3335335a4346?hhtmFrom=applicant_profile', external: true },
  ],
} as const;
