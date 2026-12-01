# Sprint 018 Report — World Editor 2.0

Дата: 01.11.2026. Статус: реализовано, ожидает ручной приёмки.

## Что изменено

- Удалены широкая сухая трава и rocky-soil прослойка Golden Sands. Их регионы, clip points, GeometryMask и контейнеры больше не создаются.
- Активная сцена перестала напрямую создавать размещаемую растительность, пустынный декор, домик, мастерскую, проектные здания, квартальные площадки и декорации.
- `public/data/world-editor-layout.json` оставлен пустым. Базовые surfaces, дороги, вода, мост и персонаж сохранены.
- World Editor получил поиск, пять категорий, понятное выбранное состояние, Clear All с confirm и Undo, surfaces width/height и прежние drag/scale/rotation/duplicate/delete/import/export.

## Каталог

- Nature: deciduous, spruce, birch, poplar, flowering tree, shrub, berry shrub, forest stone, cactus, desert rocks, dry grass.
- Buildings: cottage, workshop, analytics pavilion, cinema, GitHub Terminal, Warehouse Simulator.
- Games: Snake arcade, money button, useless box.
- Decorations: lamp, bench, flowerbed, rock.
- Surfaces: gravel, asphalt, pavers.

Все изображения переиспользуют существующие assets. Новых Gemini-изображений нет.

## Сохранение и runtime

Формат остаётся JSON v1. Обычные объекты используют id/assetId/x/y/scale/rotation; surfaces дополнительно хранят width/height. DEV автоматически держит черновик в localStorage v3. Save JSON скачивает файл, который после проверки вручную заменяет `public/data/world-editor-layout.json`. Production читает только утверждённый файл.

Коллизии, A* и interaction создаются из экземпляров layout. Для одного type допускается любое число экземпляров. Quick navigation и map используют первый экземпляр типа в порядке JSON; если его удалить, выбирается следующий.

## Проверки

- `npm run check`: успешно.
- ESLint: успешно.
- Vitest: 33 файла, 186/186 тестов.
- TypeScript и production build: успешно, 107 modules transformed.
- Browser console DEV: 0 errors/warnings.
- Browser QA: пустой layout, F2, поиск, RU/EN, три поверхности в каталоге, width=900, reload DEV draft, размещение и дублирование кинотеатра, динамический quick navigation.
- Production-отсутствие F2 подтверждено compile-time guard и тестами; отдельный browser preview после смены локального сервера был заблокирован доступом среды и остаётся короткой ручной проверкой.

## FPS

Сопоставимый исторический forest-замер Hotfix 017.2: avg 57.0 FPS, p95 18.9 ms, 3/57 long frames. После Sprint 018 в том же локальном in-app Chromium на пустом forest/editor layout: avg 60.0 FPS, p95 16.7–16.8 ms, 0/60 long frames, 50 объектов и 75 textures. Это диагностический результат, не обещание фиксированных 60 FPS.

Полный повторный проход desert/cinema/biome boundary и стресс-layout 100+ объектов необходимо выполнить вручную на целевом устройстве после построения владельцем первой композиции.

## Ограничения и ручная приёмка

- Реки, озеро, дороги и границы биомов не редактируются.
- Нет загрузки PNG, сервера, БД или записи в GitHub.
- Проверить drag на разных zoom, три surfaces с rotation, Clear/Undo, export/import пустого и большого layout, каждый interactive panel/link, A* вокруг новых коллизий и production без F2.
- Публикация, push и release не выполнялись.
