import type { Lang } from '../config';

const ru = {
  'settings.effectsFull':'Обычные','settings.effectsReduced':'Пониженные','settings.effectsOff':'Выключены',
  'place.valley':'Зелёная долина','place.archive':'Комната архива','brand.eyebrow':'Интерактивное портфолио','brand.title':'Мир Евгения','brand.status':'Исследуйте долину или откройте быстрый доступ','nav.menu':'Меню','nav.about':'Обо мне','nav.projects':'Проекты','nav.contact':'Контакты','nav.controls':'Управление','nav.close':'Закрыть','nav.explore':'Начать исследование','intro.kicker':'Первая глава · Зелёная долина','intro.title':'Проекты, в которые можно войти','intro.body':'Я — Евгений. Создаю аналитические инструменты, браузерные эксперименты и интерактивные истории. Пройдитесь по миру с енотом или сразу откройте нужный раздел.','intro.hint':'WASD / стрелки · клик — идти · E — взаимодействовать','prompt.prefix':'E · ','interaction.cottage':'зайти в Дом енота','interaction.workshop':'открыть Мастерскую проектов','interaction.portal':'войти в Архив','interaction.exit':'вернуться в долину','interaction.snake':'запустить Змейку','interaction.secret':'осмотреть странный камень','panel.about.kicker':'Дом енота','panel.about.title':'Обо мне','panel.about.body':'Я превращаю идеи и данные в понятные работающие продукты: от аналитики и автоматизации до небольших игр и визуальных экспериментов. Мне важны ясная архитектура, внимание к деталям и опыт человека по ту сторону экрана.','panel.projects.kicker':'Мастерская','panel.projects.title':'Избранные проекты','panel.projects.body':'Все проекты доступны без обязательной прогулки по карте. Один из них уже подключён как независимое приложение.','panel.contact.kicker':'Станция связи','panel.contact.title':'Давайте делать полезные вещи','panel.contact.body':'Актуальные ссылки и прямые контакты будут добавлены перед публикацией. Пока можно посмотреть код и эксперименты на GitHub.','panel.controls.kicker':'Полевой справочник','panel.controls.title':'Управление','panel.secret.kicker':'Секрет найден','panel.secret.title':'Мир отвечает внимательным','panel.secret.body':'Вы заметили деталь, мимо которой легко пройти. На карте мира появился ещё один фрагмент истории.','controls.move':'WASD / стрелки — идти','controls.click':'Клик — построить маршрут','controls.interact':'E — взаимодействовать','controls.escape':'Esc — закрыть окно','project.snake.title':'Змейка','project.snake.desc':'Классическая браузерная игра с RU/EN и локальными результатами.','project.warehouse.title':'Симулятор склада','project.warehouse.desc':'Сценарный тренажёр складских процессов.','project.cinema.title':'Кинотеатр','project.cinema.desc':'Коллекция фильмов, музыки и визуальных экспериментов.','project.available':'Играть','project.soon':'Скоро в мире','toast.unreachable':'Ближайшая доступная точка выбрана автоматически.','toast.secret':'Секрет добавлен в полевой журнал.','mobile.note':'На мобильном весь контент доступен через меню; полное сенсорное управление появится позже.','footer.chapter':'ИССЛЕДУЕМЫЙ МИР','link.github':'Открыть GitHub','aria.lang':'Switch to English',
  'place.forest':'Лесная тропа','interaction.forest':'выйти на Лесную тропу','interaction.valley':'вернуться в Зелёную долину','interaction.hollow':'осмотреть светящееся дупло','interaction.brook':'прислушаться к ручью','map.title':'Мини-карта','map.toggle':'Свернуть мини-карту','settings.sound':'Звук','settings.volume':'Громкость','settings.effects':'Эффекты','save.continueTitle':'Продолжить путешествие?','save.continueBody':'Сохранённая экспедиция найдена. Продолжите с последнего места или начните новую прогулку.','save.continue':'Продолжить','save.restart':'Начать сначала'
  ,'nav.findings':'Находки','panel.findings.kicker':'Полевой журнал','panel.findings.title':'Находки','panel.findings.body':'Маленькие истории, замеченные во время прогулки.','findings.progress':'Найдено {found} из {total}','findings.hidden':'Неизвестная находка','findings.hint':'Продолжайте исследовать мир','toast.finding':'Новая находка добавлена в журнал.','finding.note.title':'Старая записка','finding.note.desc':'На полях — набросок долины и фраза: «Хорошая система оставляет место для любопытства».','finding.blueprint.title':'Свёрнутый чертёж','finding.blueprint.desc':'Механизм похож на портал, но в углу подписано: «Версия 17. Почти безопасно».','finding.badge.title':'Жетон ЕНОТКОРПА','finding.badge.desc':'Потёртая эмблема отдела перспективных раскопок. Номер сотрудника подозрительно похож на 001.','finding.tracks.title':'Неизвестные следы','finding.tracks.desc':'Следы идут к ручью, исчезают на камнях и снова появляются совсем в другой стороне.','finding.stone.title':'Шепчущий камень','finding.stone.desc':'Если приложить ухо, слышен далёкий шум серверной — или просто лесной ветер.','map.you':'Енот','map.exit':'Переход'
} as const;

const en: Record<keyof typeof ru,string> = {
  'settings.effectsFull':'Normal','settings.effectsReduced':'Reduced','settings.effectsOff':'Off',
  'place.valley':'Green Valley','place.archive':'Archive Room','brand.eyebrow':'Interactive portfolio','brand.title':"Evgeny's world",'brand.status':'Explore the valley or use quick access','nav.menu':'Menu','nav.about':'About','nav.projects':'Projects','nav.contact':'Contact','nav.controls':'Controls','nav.close':'Close','nav.explore':'Start exploring','intro.kicker':'Chapter one · Green Valley','intro.title':'Projects you can walk into','intro.body':"I'm Evgeny. I build analytical tools, browser experiments and interactive stories. Travel through the world with the raccoon—or jump straight to what you need.",'intro.hint':'WASD / arrows · click to move · E to interact','prompt.prefix':'E · ','interaction.cottage':'enter the Raccoon House','interaction.workshop':'open the Project Workshop','interaction.portal':'enter the Archive','interaction.exit':'return to the valley','interaction.snake':'launch Snake','interaction.secret':'inspect the strange stone','panel.about.kicker':'Raccoon House','panel.about.title':'About me','panel.about.body':'I turn ideas and data into clear, working products—from analytics and automation to small games and visual experiments. I care about sound architecture, crafted details and the experience of the person on the other side of the screen.','panel.projects.kicker':'Workshop','panel.projects.title':'Selected projects','panel.projects.body':'Every important project is available without a mandatory walk across the map. One is already connected as an independent app.','panel.contact.kicker':'Signal station','panel.contact.title':"Let's make something useful",'panel.contact.body':'Current links and direct contacts will be added before publication. For now, explore code and experiments on GitHub.','panel.controls.kicker':'Field guide','panel.controls.title':'Controls','panel.secret.kicker':'Secret found','panel.secret.title':'The world rewards attention','panel.secret.body':'You noticed a detail that is easy to miss. Another fragment of the world story has appeared on your map.','controls.move':'WASD / arrows — move','controls.click':'Click — build a route','controls.interact':'E — interact','controls.escape':'Esc — close window','project.snake.title':'Snake','project.snake.desc':'A classic browser game with RU/EN and local scores.','project.warehouse.title':'Warehouse Simulator','project.warehouse.desc':'A scenario-based warehouse operations trainer.','project.cinema.title':'Cinema','project.cinema.desc':'A collection of films, music and visual experiments.','project.available':'Play','project.soon':'Coming to the world','toast.unreachable':'The nearest reachable point was selected automatically.','toast.secret':'Secret added to the field journal.','mobile.note':'On mobile, all content is available through the menu; full touch controls arrive later.','footer.chapter':'EXPLORE THE WORLD','link.github':'Open GitHub','aria.lang':'Переключить на русский',
  'place.forest':'Forest Trail','interaction.forest':'take the Forest Trail','interaction.valley':'return to Green Valley','interaction.hollow':'inspect the glowing hollow','interaction.brook':'listen to the brook','map.title':'Mini-map','map.toggle':'Collapse mini-map','settings.sound':'Sound','settings.volume':'Volume','settings.effects':'Effects','save.continueTitle':'Continue your journey?','save.continueBody':'A saved expedition was found. Continue where you left off or begin a new walk.','save.continue':'Continue','save.restart':'Start over'
  ,'nav.findings':'Findings','panel.findings.kicker':'Field journal','panel.findings.title':'Findings','panel.findings.body':'Small stories noticed while exploring.','findings.progress':'Found {found} of {total}','findings.hidden':'Unknown finding','findings.hint':'Keep exploring the world','toast.finding':'A new finding was added to the journal.','finding.note.title':'Old note','finding.note.desc':'A valley sketch and one line in the margin: “A good system leaves room for curiosity.”','finding.blueprint.title':'Rolled blueprint','finding.blueprint.desc':'The mechanism resembles a portal, but the corner says: “Version 17. Almost safe.”','finding.badge.title':'ENOTCORP badge','finding.badge.desc':'A worn emblem from the Advanced Excavation Department. The employee number looks suspiciously like 001.','finding.tracks.title':'Unknown tracks','finding.tracks.desc':'The tracks reach the brook, vanish on the stones, then reappear in a completely different direction.','finding.stone.title':'Whispering stone','finding.stone.desc':'Press an ear to it and you can hear a distant server room—or perhaps only forest wind.','map.you':'Raccoon','map.exit':'Transition'
};

const sprint3={
  ru:{
    'place.technology':'Технологический квартал','place.festival':'Фестивальная лощина','place.industrial':'Индустриальная гавань','interaction.workshop.enter':'Портфолио проектов',
    'interaction.cottage.enter':'Войти','panel.cottage.title':'Обо мне + Контакты',
    'interaction.contacts':'открыть станцию связи','interaction.technology':'перейти в Технологический квартал','interaction.festival':'перейти в Фестивальную лощину','interaction.industrial':'спуститься в Индустриальную гавань',
    'interaction.analytics':'открыть аналитический центр','interaction.laboratory':'открыть портфолио проектов','interaction.github':'открыть терминал GitHub','interaction.cinema':'войти в кинотеатр','interaction.uselessBox':'испытать бесполезную коробку','interaction.hunters':'начать историю охотников','interaction.moneyButton':'нажать денежную кнопку','interaction.warehouse':'запустить симулятор склада',
    'project.about.title':'Обо мне','project.about.desc':'Опыт, подход и принципы работы автора этого мира.','project.contacts.title':'Контакты','project.contacts.desc':'Email, Telegram и актуальное резюме.',
    'project.uselessBox.title':'Бесполезная коробка','project.uselessBox.desc':'Механическая браузерная шутка, которая сопротивляется нажатию.','project.hunters.title':'Охотники','project.hunters.desc':'Самостоятельная dark-fantasy история с атмосферным интерфейсом.','project.moneyButton.title':'Генератор денег','project.moneyButton.desc':'Маленький абсурдный эксперимент с одной очень важной кнопкой.',
    'project.analytics.title':'Аналитический центр','project.analytics.desc':'Рабочий DataLens-дашборд с аналитикой и интерактивными срезами.','project.laboratory.title':'Портфолио проектов','project.github.title':'GitHub','project.github.desc':'Исходный код, эксперименты и технические проекты.',
    'project.open':'Открыть','nav.quick':'Быстрый доступ','toast.discovery':'Рядом есть что-то интересное. Осмотритесь.','panel.projects.body':'Полный каталог Portfolio 1.0: игры, аналитика, эксперименты и разделы. Всё доступно напрямую и через мир.','panel.contact.body':'Напишите удобным способом или откройте актуальное резюме.',
    'finding.signal.title':'Осколок сигнала','finding.signal.desc':'Фрагмент телеметрии повторяет один и тот же вопрос: «Что измерять после того, как всё измерено?»','finding.ticket.title':'Фестивальный билет','finding.ticket.desc':'Билет действителен для одного фильма, двух игр и неограниченного любопытства.','finding.manifest.title':'Грузовой манифест','finding.manifest.desc':'В накладной перечислены идеи, прототипы и одна коробка с пометкой «не открывать».','map.project':'Проект','map.finding':'Находка',
  },
  en:{
    'place.technology':'Technology Quarter','place.festival':'Festival Hollow','place.industrial':'Industrial Harbor','interaction.workshop.enter':'Project Portfolio',
    'interaction.cottage.enter':'Enter','panel.cottage.title':'About + Contact',
    'interaction.contacts':'open the signal station','interaction.technology':'enter the Technology Quarter','interaction.festival':'enter Festival Hollow','interaction.industrial':'descend to Industrial Harbor',
    'interaction.analytics':'open the analytics center','interaction.laboratory':'open the project portfolio','interaction.github':'open the GitHub terminal','interaction.cinema':'enter the cinema','interaction.uselessBox':'test the useless box','interaction.hunters':'begin the hunters story','interaction.moneyButton':'press the money button','interaction.warehouse':'launch the warehouse simulator',
    'project.about.title':'About','project.about.desc':'Experience, approach and principles behind this world.','project.contacts.title':'Contacts','project.contacts.desc':'Email, Telegram and the current résumé.',
    'project.uselessBox.title':'Useless Box','project.uselessBox.desc':'A mechanical browser joke that resists every click.','project.hunters.title':'Hunters','project.hunters.desc':'A standalone dark-fantasy story with an atmospheric interface.','project.moneyButton.title':'Money Generator','project.moneyButton.desc':'A tiny absurd experiment with one very important button.',
    'project.analytics.title':'Analytics Center','project.analytics.desc':'A live DataLens dashboard with analytics and interactive slices.','project.laboratory.title':'Project Portfolio','project.github.title':'GitHub','project.github.desc':'Source code, experiments and technical projects.',
    'project.open':'Open','nav.quick':'Quick access','toast.discovery':'Something interesting is nearby. Look around.','panel.projects.body':'The complete Portfolio 1.0 catalog: games, analytics, experiments and sections. Everything is available directly and through the world.','panel.contact.body':'Use any convenient channel or open the current résumé.',
    'finding.signal.title':'Signal fragment','finding.signal.desc':'A telemetry fragment repeats one question: “What do you measure after everything is measured?”','finding.ticket.title':'Festival ticket','finding.ticket.desc':'Valid for one film, two games and unlimited curiosity.','finding.manifest.title':'Cargo manifest','finding.manifest.desc':'The list names ideas, prototypes and one crate marked “do not open.”','map.project':'Project','map.finding':'Finding',
  }
} as const;

const sprint12 = {
  ru: {
    'map.world':'Навигация','map.worldTitle':'Карта мира','map.open':'Открыть карту','map.collapse':'Свернуть мини-карту','map.expand':'Развернуть мини-карту','map.currentView':'Текущий обзор','map.locations':'Локации','map.location':'Выбранная локация','map.openLocation':'Открыть локацию','map.bridge':'Мост',
    'location.cottage.title':'Дом енота','location.cottage.desc':'Обо мне, подход к работе и способы связаться.','location.workshop.title':'Портфолио проектов','location.workshop.desc':'Откройте каталог профессиональных и личных проектов в области аналитики, автоматизации, искусственного интеллекта и разработки цифровых решений.','location.analytics.title':'Аналитический центр','location.analytics.desc':'Рабочий DataLens-дашборд с аналитикой и интерактивными срезами.','location.cinema.title':'Лесной кинотеатр','location.cinema.desc':'Авторская медиатека фильмов, музыки, изображений и визуальных экспериментов.','location.games.title':'Игровая поляна','location.games.desc':'Проверенная подборка браузерных игр и самостоятельных интерактивных проектов.',
    'interaction.world.analytics':'Открыть Аналитический центр','interaction.world.cinema':'Войти в кинотеатр','interaction.world.games':'Открыть игры',
    'panel.analytics.kicker':'Данные и визуализация','panel.analytics.action':'Открыть DataLens','panel.cinema.kicker':'Фильмы и медиа','panel.cinema.action':'Открыть кинотеатр','panel.games.kicker':'Игры и эксперименты','panel.games.title':'Игровая поляна','panel.games.body':'Здесь собраны проекты из прежней Фестивальной лощины: законченные браузерные игры, интерактивная история и небольшие эксперименты.',
  },
  en: {
    'map.world':'Navigation','map.worldTitle':'World map','map.open':'Open map','map.collapse':'Collapse mini-map','map.expand':'Expand mini-map','map.currentView':'Current view','map.locations':'Locations','map.location':'Selected location','map.openLocation':'Open location','map.bridge':'Bridge',
    'location.cottage.title':'Raccoon House','location.cottage.desc':'About me, how I work and ways to get in touch.','location.workshop.title':'Project Portfolio','location.workshop.desc':'Explore a collection of professional and personal projects in analytics, automation, artificial intelligence, and digital solution development.','location.analytics.title':'Analytics Center','location.analytics.desc':'A live DataLens dashboard with analytics and interactive slices.','location.cinema.title':'Forest Cinema','location.cinema.desc':'A personal media library of films, music, images and visual experiments.','location.games.title':'Game Clearing','location.games.desc':'A curated set of browser games and standalone interactive projects.',
    'interaction.world.analytics':'Open the Analytics Center','interaction.world.cinema':'Enter the cinema','interaction.world.games':'Open games',
    'panel.analytics.kicker':'Data and visualization','panel.analytics.action':'Open DataLens','panel.cinema.kicker':'Films and media','panel.cinema.action':'Open cinema','panel.games.kicker':'Games and experiments','panel.games.title':'Game Clearing','panel.games.body':'Projects from the former Festival Hollow live here: complete browser games, an interactive story and small experiments.',
  },
} as const;




const sprint17 = {
  ru: {
    'welcome.kicker': 'Portfolio 2.0 · Интерактивный мир',
    'welcome.title': 'Добро пожаловать в мой мир! 🦝',
    'welcome.body': 'Меня зовут Евгений. Я аналитик с опытом автоматизации, разработки цифровых решений и применения искусственного интеллекта.\nМои интересы давно вышли за рамки одной профессии. Чтобы объединить разнообразные проекты и показать не только результаты, но и свой подход к решению задач, я создал Portfolio 2.0 — интерактивный мир с собственными локациями, обитателями и экспериментами.\nХотите сразу познакомиться с моими работами? Откройте «Локации» в правом верхнем углу и выберите «Портфолио проектов».\nИли отправляйтесь исследовать мир самостоятельно. Здесь всегда найдётся что-то новое!',
    'welcome.move': 'Движение',
    'welcome.run': 'Бег',
    'welcome.click': 'Автомаршрут',
    'welcome.map': 'Карта мира',
    'welcome.quick': 'WASD — движение · Shift — бег · E — взаимодействие · M — карта мира. Для быстрого перехода к проектам откройте «Локации» в правом верхнем углу и выберите «Лабораторию».',
    'welcome.start': 'Исследовать мир',

    'info.open': 'Открыть информацию о портфолио',
    'quick.toggle': 'Локации',
    'quick.kicker': 'Быстрый переход',
    'quick.title': 'Куда отправимся?',
    'quick.body': 'Переход переносит енота к безопасному входу. Взаимодействие с объектом остаётся за вами.',
    'quick.close': 'Закрыть быстрое меню',
    'quick.start': '🏠 На старт',
    'quick.observatory': 'Обсерватория',

    'mobile.recommend': 'Для полноценного путешествия рекомендуется открыть портфолио на компьютере.',
    'mobile.close': 'Закрыть уведомление',

    'location.github.title': 'GitHub-терминал',
    'location.github.desc': 'Исходный код, эксперименты и технические проекты автора.',
    'location.warehouse.title': 'Warehouse Simulator',
    'location.warehouse.desc': 'Сценарный тренажёр управления складскими процессами.',

    'interaction.world.github': 'Открыть GitHub-терминал',
    'interaction.world.warehouse': 'Запустить Warehouse Simulator',

    'panel.github.kicker': 'Код и эксперименты',
    'panel.github.action': 'Открыть GitHub',
    'panel.warehouse.kicker': 'Индустриальная логистика',
    'panel.warehouse.action': 'Открыть симулятор',
  },

  en: {
    'welcome.kicker': 'Portfolio 2.0 · Interactive World',
    'welcome.title': 'Welcome to My World! 🦝',
    'welcome.body': 'My name is Evgeny. I am a data analyst with experience in automation, digital solution development, and applying artificial intelligence.\nMy interests extend far beyond a single profession. To bring together my diverse projects and showcase not only the results but also my approach to problem-solving, I created Portfolio 2.0 — an interactive world with its own locations, inhabitants, and experiments.\nWant to explore my work right away? Open “Locations” in the upper-right corner and select “Project Portfolio”.\nOr feel free to explore the world at your own pace. There\'s always something new to discover!',
    'welcome.move': 'Movement',
    'welcome.run': 'Run',
    'welcome.click': 'Auto-route',
    'welcome.map': 'World Map',
    'welcome.quick': 'WASD — move · Shift — run · E — interact · M — world map. To jump straight to the projects, open “Locations” in the upper-right corner and select “Laboratory”.',
    'welcome.start': 'Explore the World',

    'info.open': 'Open portfolio information',
    'quick.toggle': 'Locations',
    'quick.kicker': 'Quick Travel',
    'quick.title': 'Where to?',
    'quick.body': 'Quick travel places the raccoon at a safe entrance. You still choose when to interact.',
    'quick.close': 'Close quick navigation',
    'quick.start': '🏠 Back to Start',
    'quick.observatory': 'Observatory',

    'mobile.recommend': 'For the full journey, we recommend opening the portfolio on a computer.',
    'mobile.close': 'Close notice',

    'location.github.title': 'GitHub Terminal',
    'location.github.desc': 'Source code, experiments and technical projects by the author.',
    'location.warehouse.title': 'Warehouse Simulator',
    'location.warehouse.desc': 'A scenario-based warehouse operations trainer.',

    'interaction.world.github': 'Open the GitHub terminal',
    'interaction.world.warehouse': 'Launch Warehouse Simulator',

    'panel.github.kicker': 'Code and Experiments',
    'panel.github.action': 'Open GitHub',
    'panel.warehouse.kicker': 'Industrial Logistics',
    'panel.warehouse.action': 'Open Simulator',
  },
} as const;




const sprint27 = {
  ru: {
    'interaction.observatory.enter': 'Посетить обсерваторию',
    'interaction.information.open': 'Прочитать информационный стенд',
    'panel.observatory.kicker': 'ЕНОТКОРП · ОКНО ВО ВСЕЛЕННУ',
    'panel.observatory.title': 'Добро пожаловать в обсерваторию',
    'panel.observatory.lead': 'Настоящий космос ждёт тебя.',
    'panel.observatory.body': 'Ты прошёл через леса, пустыни и снежные горы. А теперь пришло время посмотреть гораздо дальше.\n\nЗа дверями этой обсерватории открывается окно в настоящую Вселенную: далёкие галактики, туманности, планеты и удивительные явления космоса.\n\nЗдесь виртуальный мир встречается с реальными космическими исследованиями. Обсерватория использует открытые научные данные и материалы NASA.',
    'panel.observatory.closing': 'Подними взгляд. Впереди — бесконечность.',
    'panel.observatory.action': '🚀 Открыть окно во Вселенную',
    'panel.observatory.caption': 'Путешествие продолжится в NASA Observatory',
    'panel.observatory.note': 'Создано из любопытства. Посвящено Вселенной. ✨',
    'panel.worldInfo.kicker': 'ЕНОТКОРП · Portfolio 2.0',
    'panel.worldInfo.title': 'О проекте — Portfolio 2.0',
    'panel.worldInfo.lead': 'Это не совсем обычное портфолио. Это мой собственный маленький мир.',
    'panel.worldInfo.body': 'Здесь есть дороги, ведущие в неизвестность, леса, горы, пустыни и джунгли. У каждого уголка свой характер, свои обитатели и свои секреты.\n\nЭтот мир родился из простой идеи: почему бы вместо привычной страницы с резюме и списком проектов не создать место, по которому можно путешествовать?\n\nЗдесь мои профессиональные проекты соседствуют с экспериментами, фантазиями и маленькими историями. Некоторые места рассказывают о моей работе, другие — об увлечениях, путешествиях и вещах, которые меня вдохновляют.\n\nЗдесь можно встретить животных, забрести в дремучий лес, отыскать необычные места или просто гулять без определённой цели.\n\nУ этого мира нет окончательной версии. Он меняется, развивается и растёт вместе со мной.',
    'panel.worldInfo.closing': 'Я не знаю, что появится здесь завтра. Но именно это мне и нравится.',
    'panel.worldInfo.afterword': 'Добро пожаловать. Исследуйте, удивляйтесь и не бойтесь сворачивать с дороги.\n\nВедь самое интересное часто находится там, куда никто не собирался идти.',
    'panel.worldInfo.credit': 'Проект создан с использованием инструментов искусственного интеллекта — от разработки программного кода до создания визуальных материалов. Концепция, творческие решения и развитие мира — результат совместной работы человека и ИИ.',
  },
  en: {
    'interaction.observatory.enter': 'Visit the observatory',
    'interaction.information.open': 'Read the information board',
    'panel.observatory.kicker': 'RACCOONCORP · WINDOW TO THE UNIVERSE',
    'panel.observatory.title': 'Welcome to the Observatory',
    'panel.observatory.lead': 'The real universe awaits.',
    'panel.observatory.body': 'You\'ve traveled through forests, deserts, and snowy mountains. Now it\'s time to look much further.\n\nBeyond this observatory lies a window into the real universe: distant galaxies, nebulae, planets, and extraordinary cosmic phenomena.\n\nThis is where a virtual world meets real space exploration. The observatory uses open scientific data and materials from NASA.',
    'panel.observatory.closing': 'Look up. Infinity awaits.',
    'panel.observatory.action': '🚀 Open the Window to the Universe',
    'panel.observatory.caption': 'Your journey continues in NASA Observatory',
    'panel.observatory.note': 'Born from curiosity. Dedicated to the Universe. ✨',
    'panel.worldInfo.kicker': 'RACCOONCORP · Portfolio 2.0',
    'panel.worldInfo.title': 'About the Project — Portfolio 2.0',
    'panel.worldInfo.lead': 'This isn\'t quite an ordinary portfolio. It\'s my own little world.',
    'panel.worldInfo.body': 'Here, roads lead into the unknown, through forests, mountains, deserts, and jungles. Every corner has its own character, inhabitants, and secrets.\n\nThis world began with a simple idea: instead of creating a traditional page with a résumé and a list of projects, why not build a place you can actually explore?\n\nHere, my professional projects coexist with experiments, imagination, and little stories. Some places reflect my work, while others are inspired by my interests, travels, and the things that fascinate me.\n\nYou can encounter animals, wander into a deep forest, discover unusual places, or simply explore without a particular destination.\n\nThis world has no final version. It changes, evolves, and grows alongside me.',
    'panel.worldInfo.closing': 'I don\'t know what will appear here tomorrow. And that\'s exactly what I love about it.',
    'panel.worldInfo.afterword': 'Welcome. Explore, stay curious, and don\'t be afraid to wander off the beaten path.\n\nAfter all, the most interesting discoveries often happen where you never planned to go.',
    'panel.worldInfo.credit': 'This project was created using artificial intelligence tools — from software development to visual asset creation. Its concept, creative direction, and ongoing evolution are the result of human–AI collaboration.',
  },
} as const;

export const dictionaries = {
  ru: { ...ru, ...sprint3.ru, ...sprint12.ru, ...sprint17.ru, ...sprint27.ru, 'portfolio.title': 'Портфолио проектов' },
  en: { ...en, ...sprint3.en, ...sprint12.en, ...sprint17.en, ...sprint27.en, 'portfolio.title': 'Project Portfolio' },
};
export type TranslationKey = keyof typeof dictionaries.ru;
export function translate(lang: Lang, key: string) { return dictionaries[lang][key as TranslationKey] ?? dictionaries.ru[key as TranslationKey] ?? key; }
