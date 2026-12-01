# Sprint 019 Report — World Builder

Дата: 01.11.2026

## Выполнено

- Добавлены режимы Roads и Water с полным циклом create/select/edit/delete, control points, Undo/Redo, draft и JSON.
- Дороги поддерживают Dirt, Gravel, Asphalt и Pavers, регулируемую ширину и сглаженную ось.
- Вода поддерживает River/stream и Lake/pond. Её статическая геометрия участвует в Arcade и A*, сохраняя passage существующего моста.
- Clear Objects больше не затрагивает дороги/воду; полная очистка вынесена в отдельное подтверждаемое действие.
- Интегрированы предоставленные bench.png и восьмикадровый lamp_animated.png без изменения исходников. Анимация фонарей разделяет одну Phaser animation definition.
- Расширены карта, RU/EN UI, импорт/экспорт и approved production layout. Старый Sprint 018 JSON совместим, неизвестные данные не отбрасываются молча.

## Производительность

Road/water Graphics и физические прямоугольники не создаются в `update`. Они перестраиваются только после commit/import/undo/redo/delete. Lamp sprites используют существующий периодический viewport culling; невидимая анимация приостанавливается.

## Автоматическая проверка

На момент итоговой фиксации должны пройти `npm run check`: ESLint, Vitest, TypeScript и production Vite build. Sprint 019 добавляет восемь целевых регрессий поверх 186 существовавших тестов.

## Ручная приёмка

Проверяются открытие F2, четыре вкладки, размещение bench/lamp, общая анимация нескольких фонарей, построение/редактирование всех видов дорог и воды, проход по мосту, блокировка воды для click-to-move, JSON round-trip, draft после reload, обе очистки, Undo/Redo, мини-карта, RU/EN, консоль и диагностический FPS.

Approved layout оставлен пустым. Публикация, push и release не выполняются.
