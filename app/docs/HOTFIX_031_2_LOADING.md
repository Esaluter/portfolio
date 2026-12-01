# Hotfix 031.2 — критическая загрузка мира

Сравнение использует опубликованный коммит `aa78610`, текущую production-сборку и один и тот же канонический JSON. Камера 1920×1080, стартовые координаты (2050, 2050), запас стартовой очереди 160 единиц мира. Указаны размеры файлов на диске в байтах, без HTTP-заголовков, сетевого сжатия и сторонних шрифтов. Эти цифры описывают состав загрузки, а не замер пропускной способности.

| Критические ресурсы | Sprint 031.1 | Hotfix 031.2 |
| --- | ---: | ---: |
| Текстуры и спрайт-листы | 109 файлов · 174 876 219 Б | 6 файлов · 1 845 074 Б |
| HTML, CSS и JS, включая Phaser и модуль сцены | 6 файлов · 1 713 736 Б | 6 файлов · 1 729 027 Б |
| Каноническая раскладка | 636 885 Б | 636 885 Б |
| Всего | **177 226 840 Б** | **4 210 986 Б** |

Стартовая очередь 031.1 включала все текстуры земли, а также уникальные материалы и ассеты объектов со всей карты. Сцена ждала `COMPLETE` одной очереди. Phaser позволял до 32 одновременных загрузок на настольных платформах, до 6 на Android. В Hotfix предел 6, а обычные отложенные партии содержат до 4 файлов. Текстура вне стартовой области запрашивается при приближении камеры. Крупные объекты рядом и целые комплекты анимаций, которые превышают остаток стартового бюджета, догружаются после готовности. При телепорте следующий пакет планируется для точки назначения.

Коллизии, взаимодействия и сохранения используют полный JSON. Графика дорог, воды и окраски земли создаётся по доступности материалов. Обычный вход сохраняет прежнюю стартовую точку, а возврат из локального проекта использует сохранённые в сессии координаты. Повторный вход в F2 использует тот же загрузчик, сохраняя уже полученные текстуры.

Пять базовых текстур получили версии WebP качества 94 с исходными пиксельными размерами. PNG остались в проекте. Изменение проверено декодированием и сравнением RGB. Визуальная проверка в игре остаётся частью ручного прогона.

## Точный перечень ресурсов

`data/world-editor-layout.json` входит в обе очереди подготовки. SHA-256 в новой сборке `92d37e337bb430dcb55fc7d6030419f54fab00f3c0ab040a2e74eb79c82e2a04`.

### HTML, CSS и JS обеих версий

| Sprint 031.1 | Байт | Hotfix 031.2 | Байт |
| --- | ---: | --- | ---: |
| `index.html` | 790 | `index.html` | 790 |
| `assets/index-DkkpHnao.js` | 380 918 | `assets/index-BSvHhwHJ.js` | 380 929 |
| `assets/react-Cb4AM5Ez.js` | 11 880 | `assets/react-Cb4AM5Ez.js` | 11 880 |
| `assets/index-CkI4fANw.css` | 36 846 | `assets/index-CkI4fANw.css` | 36 846 |
| `assets/createGame-DCItWXr8.js` | 75 246 | `assets/createGame-B_4NglFp.js` | 90 526 |
| `assets/phaser-DFK5Ua9d.js` | 1 208 056 | `assets/phaser-DFK5Ua9d.js` | 1 208 056 |

### Текстуры Hotfix 031.2

| Файл в порядке постановки в очередь | Байт |
| --- | ---: |
| `assets/player/idle-strip.png` | 244 700 |
| `assets/player/run-left-strip.png` | 307 856 |
| `assets/player/run-right-strip.png` | 306 118 |
| `assets/ground/grass-meadow-v2.webp` | 345 058 |
| `assets/world-editor/materials/road-dirt.png` | 599 768 |
| `assets/objects/findings/whispering-stone.png` | 41 574 |

### Текстуры Sprint 031.1

| Файл | Байт |
| --- | ---: |
| `assets/world-editor/materials/road-snow.png` | 4 942 595 |
| `assets/objects/editor/dark-forest/dark_other.png` | 3 530 392 |
| `assets/objects/editor/jungle/ruines-1.png` | 3 252 058 |
| `assets/objects/editor/jungle/jungle-mountain-green.png` | 3 176 158 |
| `assets/objects/editor/dark-forest/dark_portal.png` | 3 141 566 |
| `assets/objects/editor/jungle/jungle-mushrooms.png` | 3 128 089 |
| `assets/biomes/snow/snow_ground_seamless.png` | 3 063 257 |
| `assets/animals/sprint029/shiva.png` | 2 945 966 |
| `assets/biomes/dark-forest/dark_forest_ground.png` | 2 909 141 |
| `assets/objects/editor/dark-forest/dark_bush.png` | 2 901 219 |
| `assets/objects/editor/jungle/jungle-fern.png` | 2 878 305 |
| `assets/world/raccoon-cottage.png` | 2 839 560 |
| `assets/biomes/jungle/jungle_ground.png` | 2 806 726 |
| `assets/objects/editor/jungle/jungle-tree-3.png` | 2 797 129 |
| `assets/objects/editor/dark-forest/dark_mushrooms.png` | 2 735 609 |
| `assets/objects/editor/jungle/jungle-mountain-karst.png` | 2 662 800 |
| `assets/objects/editor/dark-forest/dark_fallen_tree.png` | 2 651 366 |
| `assets/objects/editor/jungle/jungle-mossy-boulder.png` | 2 624 612 |
| `assets/objects/editor/snow/snow-rock-large.png` | 2 588 086 |
| `assets/objects/editor/snow/snow-bush.png` | 2 549 636 |
| `assets/objects/editor/jungle/jungle-fallen-tree.png` | 2 549 427 |
| `assets/objects/editor/snow/kailash.png` | 2 509 011 |
| `assets/world/workshop.png` | 2 478 137 |
| `assets/ground/grass-meadow.png` | 2 467 060 |
| `assets/objects/editor/jungle/jungle-bush-2.png` | 2 465 737 |
| `assets/objects/editor/dark-forest/dark_tree_ancient.png` | 2 459 967 |
| `assets/objects/editor/snow/snow-rocks-group.png` | 2 375 941 |
| `assets/objects/editor/jungle/jungle-tree-1.png` | 2 363 058 |
| `assets/animals/sprint029/owl.png` | 2 358 840 |
| `assets/objects/editor/snow/snow-ice.png` | 2 354 812 |
| `assets/objects/editor/snow/mountain-2.png` | 2 353 190 |
| `assets/ground/grass-meadow-v2.png` | 2 299 823 |
| `assets/ground/grass-fern.png` | 2 270 870 |
| `assets/animals/sprint029/bear.png` | 2 241 209 |
| `assets/ground/grass-warm.png` | 2 147 666 |
| `assets/objects/editor/snow/mountain-3.png` | 2 127 995 |
| `assets/objects/editor/dark-forest/dark_dead_tree.png` | 2 123 143 |
| `assets/objects/editor/snow/snow-pine.png` | 2 111 704 |
| `assets/biomes/desert/desert_ground_seamless.png` | 2 076 108 |
| `assets/objects/editor/snow/snow-drift.png` | 2 026 781 |
| `assets/vegetation/spruce.png` | 1 972 971 |
| `assets/objects/editor/dark-forest/dark_tree.png` | 1 943 911 |
| `assets/objects/editor/desert/desert-cactus-monument.png` | 1 939 234 |
| `assets/animals/sprint029/white_gray_cat.png` | 1 923 181 |
| `assets/objects/editor/snow/mountain-1.png` | 1 918 529 |
| `assets/biomes/desert/desert_cactus_large.png` | 1 904 885 |
| `assets/animals/sprint029/eagle.png` | 1 868 733 |
| `assets/vegetation/berry-shrub.png` | 1 863 372 |
| `assets/animals/sprint029/dog.png` | 1 841 842 |
| `assets/objects/editor/observatory/observatory_02.png` | 1 839 966 |
| `assets/animals/sprint029/little_raccoon.png` | 1 799 797 |
| `assets/objects/editor/info.png` | 1 780 995 |
| `assets/animals/sprint029/scorpion.png` | 1 765 564 |
| `assets/objects/editor/observatory/observatory_03.png` | 1 763 065 |
| `assets/vegetation/poplar.png` | 1 667 891 |
| `assets/animals/sprint029/black_cat.png` | 1 665 401 |
| `assets/animals/sprint029/raccoon.png` | 1 660 465 |
| `assets/vegetation/birch.png` | 1 650 707 |
| `assets/animals/sprint029/deer.png` | 1 634 308 |
| `assets/vegetation/shrub.png` | 1 619 754 |
| `assets/animals/sprint029/fox_02.png` | 1 618 432 |
| `assets/vegetation/flowering-tree.png` | 1 577 557 |
| `assets/animals/sprint029/wolf.png` | 1 550 978 |
| `assets/animals/sprint029/ginger_cat.png` | 1 550 751 |
| `assets/objects/editor/jungle/jungle-tree-2.png` | 1 530 830 |
| `assets/vegetation/deciduous-tree.png` | 1 514 710 |
| `assets/objects/editor/snow/snow-tree.png` | 1 481 496 |
| `assets/objects/editor/snow/snow-tree-young.png` | 1 408 789 |
| `assets/objects/editor/desert/desert-tree-canopy.png` | 1 104 434 |
| `assets/vegetation/animated/deciduous-wind-strip.png` | 1 104 189 |
| `assets/vegetation/animated/birch-wind-strip.png` | 998 532 |
| `assets/objects/editor/lamp-animated.png` | 946 361 |
| `assets/objects/editor/bench.png` | 900 616 |
| `assets/objects/editor/desert/desert-tree-wide.png` | 839 971 |
| `assets/objects/editor/desert/desert-bush.png` | 828 114 |
| `assets/objects/editor/desert/desert-rock-large.png` | 813 340 |
| `assets/vegetation/animated/spruce-wind-strip.png` | 803 755 |
| `assets/world-editor/materials/road-gravel.png` | 782 916 |
| `assets/objects/editor/desert/desert-rock-medium.png` | 714 458 |
| `assets/vegetation/animated/shrub-wind-strip.png` | 695 195 |
| `assets/player/look-directions-strip.png` | 681 267 |
| `assets/objects/editor/desert/desert-pots.png` | 641 666 |
| `assets/objects/editor/desert/desert-bones.png` | 614 843 |
| `assets/objects/editor/desert/desert-cactus-flowering.png` | 604 126 |
| `assets/world-editor/materials/road-dirt.png` | 599 768 |
| `assets/objects/editor/desert/desert-tree-dead.png` | 575 825 |
| `assets/world-editor/materials/road-asphalt.png` | 550 054 |
| `assets/vegetation/animated/poplar-wind-strip.png` | 535 648 |
| `assets/world-editor/materials/water-surface.png` | 505 133 |
| `assets/objects/editor/desert/desert-cactus-round.png` | 481 791 |
| `assets/objects/projects/cinema-pavilion.png` | 325 559 |
| `assets/player/failed-strip.png` | 312 616 |
| `assets/player/run-left-strip.png` | 307 856 |
| `assets/player/run-right-strip.png` | 306 118 |
| `assets/objects/projects/analytics-pavilion.png` | 285 341 |
| `assets/objects/projects/github-terminal.png` | 279 699 |
| `assets/player/idle-strip.png` | 244 700 |
| `assets/player/review-strip.png` | 229 889 |
| `assets/player/action-strip.png` | 228 484 |
| `assets/player/waiting-strip.png` | 214 119 |
| `assets/objects/projects/warehouse-terminal.png` | 184 376 |
| `assets/player/jumping-strip.png` | 183 499 |
| `assets/player/wave-strip.png` | 163 792 |
| `assets/animals/fox/fox-run.png` | 161 610 |
| `assets/animals/fox/fox-idle.png` | 155 518 |
| `assets/animals/fox/fox-walk.png` | 150 944 |
| `assets/animals/fox/fox-sleep.png` | 124 527 |
| `assets/animals/fox/fox-sit.png` | 111 133 |
| `assets/objects/findings/whispering-stone.png` | 41 574 |

## Ручная приёмка

1. Запустите `npm run preview` в `app`. В отдельном профиле Chrome откройте DevTools → Network, включите Disable cache и проверьте холодную загрузку сначала с No throttling, затем с Fast 4G. Повторите без Disable cache. Сравнивайте запуск с опубликованной версией в одинаковом профиле и viewport. После публикации повторите проверку на публичном URL.
2. Сверьте время `portfolio-world-ready` и файлы, стартовавшие до отметки, по командам ниже. `DOMContentLoaded`, `Load` и `Finish` описывают другие моменты. Центральный запуск должен обойтись без запросов гор, Кайласа и декора других биомов до `ready`.
3. Пройдите из центра к границе биома и быстро переместитесь между локациями. Проверьте появление земли, дорожек, животных и объектов, коллизии и взаимодействия. Вернитесь из локального проекта и проверьте стартовую позицию. В `npm run dev` откройте F2 с холодного старта, проверьте каталог, импорт и экспорт.
4. Заблокируйте один отложенный запрос в DevTools. Мир должен остаться доступным. Затем проверьте отказ обязательной текстуры персонажа: стартовый экран должен перейти к ошибке с повтором. Последний прогон выполните с переключением в другую вкладку во время загрузки.

```js
const ready = performance.getEntriesByName('portfolio-world-ready').at(-1)?.startTime;
const critical = performance.getEntriesByType('resource').filter(entry => entry.startTime < ready);
console.log({ readyMs: ready, requests: critical.length, bytes: critical.reduce((n, entry) => n + entry.transferSize, 0) });
console.table(critical.map(({ name, transferSize, responseEnd }) => ({ name, transferSize, responseEnd })));
```

Локальный HTTP-тест проверил точные байты 15 файлов, включая критические активы и обе страницы кинотеатра. Целевое время публичного старта 5–10 секунд и поведение при ограниченной скорости сети требуют браузерной приёмки.
