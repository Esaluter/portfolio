import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { biomeTransitionMaterials, worldEditorAsset, worldEditorCatalog, type Lang } from '../config';
import {
  editorAnimalData, editorRoads, editorTerrainStrokes, editorWaters, isAnimalObject, parseEditorLayout, serializeEditorLayout,
  type EditorAnimalBehavior, type EditorAnimalData, type EditorCommand, type EditorRoadMaterial, type EditorUiState, type EditorWaterKind,
} from '../game/systems/worldEditorModel';
import { defaultAnimalBehavior } from '../game/systems/animalBehavior';

function downloadLayout(state: EditorUiState) {
  const blob = new Blob([serializeEditorLayout(state.layout)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'world-editor-layout.json'; anchor.click(); URL.revokeObjectURL(url);
}
const roadMaterials: { id: EditorRoadMaterial; ru: string; en: string }[] = [
  { id: 'dirt', ru: 'Грунт', en: 'Dirt' }, { id: 'gravel', ru: 'Гравий', en: 'Gravel' },
  { id: 'asphalt', ru: 'Асфальт', en: 'Asphalt' }, { id: 'pavers', ru: 'Брусчатка', en: 'Pavers' },
  { id: 'snow', ru: 'Зимняя дорога', en: 'Snow Road' },
  { id: 'jungle', ru: 'Дорога джунглей', en: 'Jungle Road' },
  { id: 'darkForest', ru: 'Дорога дремучего леса', en: 'Dark Forest Road' },
];
const categoryNames = {
  nature: { ru: 'Природа', en: 'Nature' }, snow: { ru: 'Зима', en: 'Snow' },
  jungle: { ru: 'Джунгли', en: 'Jungle' }, darkForest: { ru: 'Тёмный лес', en: 'Dark Forest' }, animals: { ru: 'Животные', en: 'Animals' },
  special: { ru: 'Уникальные', en: 'Special' },
  buildings: { ru: 'Здания', en: 'Buildings' }, games: { ru: 'Игры', en: 'Games' },
  decorations: { ru: 'Декорации', en: 'Decorations' }, surfaces: { ru: 'Поверхности', en: 'Surfaces' },
} as const;
const waterKinds: { id: EditorWaterKind; ru: string; en: string }[] = [
  { id: 'river', ru: 'Река / ручей', en: 'River / stream' }, { id: 'lake', ru: 'Озеро / водоём', en: 'Lake / pond' },
];

function AnimalProperties({ lang, speciesName, behavior, data, onCommand }: {
  lang: Lang; speciesName: string; behavior: EditorAnimalBehavior; data: EditorAnimalData; onCommand: (command: EditorCommand) => void;
}) {
  const label = (ru: string, en: string) => lang === 'ru' ? ru : en;
  const patch = (value: Partial<Omit<EditorAnimalBehavior, 'animalId'>>) => onCommand({ type: 'animal-behavior-patch', patch: value });
  const number = (field: 'walkSpeed' | 'runSpeed' | 'detectionRadius' | 'fearfulness' | 'curiosity' | 'activity', value: string) => patch({ [field]: Number(value) });
  return <>
    <b>{behavior.name || speciesName} · {behavior.animalId}</b>
    <label>{label('Имя', 'Name')}<input value={behavior.name ?? ''} placeholder={label('Необязательно', 'Optional')} onChange={event => patch({ name: event.target.value })} /></label>
    <label>{label('Режим', 'Life mode')}<select value={behavior.mode} onChange={event => patch({ mode: event.target.value as EditorAnimalBehavior['mode'] })}>
      <option value="resident">{label('Домосед', 'Resident')}</option><option value="wanderer">{label('Странник', 'Wanderer')}</option><option value="territorial">{label('Территориальный', 'Territorial')}</option>
    </select></label>
    <label>{label('Группа', 'Group')}<select value={behavior.groupId ?? ''} onChange={event => onCommand({ type: 'animal-group', groupId: event.target.value || undefined })}>
      <option value="">{label('Без группы', 'No group')}</option>{data.groups.map(group => <option key={group.id} value={group.id}>{group.name || group.id}</option>)}
    </select></label>
    <p>{label('Территории', 'Territories')}</p>
    {data.territories.length ? data.territories.map(territory => <label className="world-editor-check" key={territory.id}><input type="checkbox" checked={behavior.territoryIds.includes(territory.id)} onChange={() => onCommand({ type: 'animal-territory-toggle', territoryId: territory.id })} />{territory.name || territory.id}</label>) : <p>{label('Территории ещё не созданы.', 'No territories yet.')}</p>}
    <label>{label('Ходьба', 'Walk speed')}<input type="number" min="20" max="600" value={behavior.walkSpeed} onChange={event => number('walkSpeed', event.target.value)} /></label>
    <label>{label('Бег', 'Run speed')}<input type="number" min="20" max="900" value={behavior.runSpeed} onChange={event => number('runSpeed', event.target.value)} /></label>
    <label>{label('Обнаружение', 'Detection')}<input type="number" min="64" max="1600" value={behavior.detectionRadius} onChange={event => number('detectionRadius', event.target.value)} /></label>
    {([['fearfulness', 'Пугливость', 'Fearfulness'], ['curiosity', 'Любопытство', 'Curiosity'], ['activity', 'Активность', 'Activity']] as const).map(([field, ru, en]) => <label key={field}>{label(ru, en)} <output>{behavior[field]}</output><input type="range" min="0" max="100" value={behavior[field]} onChange={event => number(field, event.target.value)} /></label>)}
    {([['allowWalk', 'Разрешить прогулки', 'Allow walking'], ['allowRest', 'Разрешить отдых', 'Allow resting'], ['allowSleep', 'Разрешить сон', 'Allow sleep'], ['reactToPlayer', 'Реагировать на игрока', 'React to player'], ['autonomous', 'Автономное поведение', 'Autonomous behavior']] as const).map(([field, ru, en]) => <label className="world-editor-check" key={field}><input type="checkbox" checked={behavior[field]} onChange={event => patch({ [field]: event.target.checked })} />{label(ru, en)}</label>)}
    <div><button onClick={() => onCommand({ type: 'duplicate' })}>{label('Дублировать', 'Duplicate')}</button><button onClick={() => onCommand({ type: 'delete' })}>{label('Удалить', 'Delete')}</button></div>
  </>;
}

export function WorldEditorPanel({ lang, state, onCommand, onExit }: {
  lang: Lang; state: EditorUiState; onCommand: (command: EditorCommand) => void; onExit: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null); const [search, setSearch] = useState('');
  const label = (ru: string, en: string) => lang === 'ru' ? ru : en;
  const selectedObject = state.selectedKind === 'object' ? state.layout.objects.find(object => object.id === state.selectedId) : undefined;
  const selectedAsset = selectedObject ? worldEditorAsset(selectedObject.assetId) : null;
  const selectedRoad = state.selectedKind === 'road' ? editorRoads(state.layout).find(road => road.id === state.selectedId) : undefined;
  const selectedWater = state.selectedKind === 'water' ? editorWaters(state.layout).find(water => water.id === state.selectedId) : undefined;
  const animalData = editorAnimalData(state.layout);
  const selectedAnimal = selectedObject && isAnimalObject(selectedObject) ? selectedObject : undefined;
  const selectedAnimalBehavior = selectedAnimal ? animalData.behaviors.find(behavior => behavior.animalId === selectedAnimal.id) ?? defaultAnimalBehavior(selectedAnimal) : undefined;
  const selectedTerritory = state.selectedKind === 'territory' ? animalData.territories.find(territory => territory.id === state.selectedId) : undefined;
  const selectedGroup = state.selectedKind === 'group' ? animalData.groups.find(group => group.id === state.selectedId) : undefined;
  const animalAssets = worldEditorCatalog.filter(asset => asset.source.kind === 'animal');
  const grouped = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(lang);
    const filtered = worldEditorCatalog.filter(asset => asset.source.kind !== 'animal' && (!query || asset.name[lang].toLocaleLowerCase(lang).includes(query)));
    return Object.entries(filtered.reduce<Record<string, typeof filtered>>((groups, asset) => {
      (groups[asset.category] ??= []).push(asset); return groups;
    }, {}));
  }, [lang, search]);
  const patchNumber = (field: 'x' | 'y' | 'scale' | 'rotation' | 'width' | 'height', value: string) => {
    const parsed = Number(value); if (Number.isFinite(parsed)) onCommand({ type: 'patch', patch: { [field]: parsed } });
  };
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    const layout = parseEditorLayout(await file.text());
    if (layout) onCommand({ type: 'import', layout });
    else alert(label('Некорректный или несовместимый JSON. Текущая раскладка не изменена.', 'Invalid or incompatible JSON. The current layout was not changed.'));
  };
  const drawMinimum = (state.mode === 'water' && state.waterKind === 'lake') || (state.mode === 'animals' && state.animalTool === 'territory-polygon') ? 3 : 2;
  const terrainMaterials = Object.entries(biomeTransitionMaterials) as [typeof state.terrainMaterial, (typeof biomeTransitionMaterials)[typeof state.terrainMaterial]][];

  return <section className="world-editor" aria-label={label('Редактор мира', 'World editor')}>
    <header><strong>World Builder</strong><span>DEV · F2</span><button onClick={onExit} aria-label={label('Выйти', 'Exit')}>×</button></header>
    <nav>{([
      ['select', label('Выбрать', 'Select')], ['place', label('Объекты', 'Objects')],
      ['animals', label('Животные', 'Animals')],
      ['roads', label('Дороги', 'Roads')], ['water', label('Вода', 'Water')],
      ['transitions', label('Кисть', 'Terrain Paint')],
    ] as const).map(([mode, text]) => <button key={mode} className={state.mode === mode ? 'active' : ''} onClick={() => onCommand({ type: 'mode', mode })}>{text}</button>)}</nav>
    <div className="world-editor-body">
      <aside className="world-editor-catalog">
        {state.mode === 'animals' ? <div className="world-editor-animals">
          <small>{label('Виды животных', 'Animal species')}</small>
          <button className={state.animalTool === 'select' ? 'active' : ''} onClick={() => onCommand({ type: 'animal-tool', tool: 'select' })}>{label('Выбирать на карте', 'Select on map')}</button>
          {animalAssets.map(asset => <button key={asset.id} className={state.assetId === asset.id && state.animalTool === 'place' ? 'active' : ''} onClick={() => onCommand({ type: 'asset', assetId: asset.id })}>{label('Разместить', 'Place')} · {asset.name[lang]}</button>)}
          <small>{label('Территории', 'Territories')}</small>
          <button className={state.animalTool === 'territory-circle' ? 'active' : ''} onClick={() => onCommand({ type: 'animal-tool', tool: 'territory-circle' })}>{label('Новая круглая', 'New circle')}</button>
          <button className={state.animalTool === 'territory-polygon' ? 'active' : ''} onClick={() => onCommand({ type: 'animal-tool', tool: 'territory-polygon' })}>{label('Нарисовать область', 'Draw polygon')}</button>
          {animalData.territories.map(territory => <button key={territory.id} className={state.selectedKind === 'territory' && state.selectedId === territory.id ? 'active' : ''} onClick={() => onCommand({ type: 'territory-select', id: territory.id })}>{territory.name || territory.id}<i>{territory.shape === 'circle' ? '○' : '◇'}</i></button>)}
          <small>{label('Группы', 'Groups')}</small>
          <button onClick={() => onCommand({ type: 'group-create' })}>+ {label('Создать группу', 'Create group')}</button>
          {animalData.groups.map(group => <button key={group.id} className={state.selectedKind === 'group' && state.selectedId === group.id ? 'active' : ''} onClick={() => onCommand({ type: 'group-select', id: group.id })}>{group.name || group.id}<i>{group.animalIds.length}</i></button>)}
        </div> : state.mode === 'transitions' ? <div className="world-editor-transitions">
          <small>{label('Кисть поверхности', 'Terrain paint')}</small>
          <label>{label('Материал', 'Material')}<select value={state.terrainMaterial} onChange={event => onCommand({ type: 'terrain-material', material: event.target.value as typeof state.terrainMaterial })}>{terrainMaterials.map(([id, material]) => <option key={id} value={id}>{material.name[lang]}</option>)}</select></label>
          <label>{label('Размер', 'Size')}<output>{Math.round(state.brushSize)}</output><input aria-label={label('Размер кисти', 'Brush size')} type="range" min="32" max="1024" step="8" value={state.brushSize} onChange={event => onCommand({ type: 'brush-size', value: Number(event.target.value) })} /></label>
          <label>{label('Мягкость', 'Softness')}<output>{Math.round(state.brushSoftness * 100)}%</output><input aria-label={label('Мягкость краёв', 'Edge softness')} type="range" min="0" max="1" step="0.05" value={state.brushSoftness} onChange={event => onCommand({ type: 'brush-softness', value: Number(event.target.value) })} /></label>
          <label>{label('Интенсивность', 'Intensity')}<output>{Math.round(state.brushIntensity * 100)}%</output><input aria-label={label('Интенсивность кисти', 'Brush intensity')} type="range" min="0.05" max="1" step="0.05" value={state.brushIntensity} onChange={event => onCommand({ type: 'brush-intensity', value: Number(event.target.value) })} /></label>
          <label className="world-editor-toggle-control"><input type="checkbox" checked={state.brushEraser} onChange={event => onCommand({ type: 'brush-eraser', enabled: event.target.checked })} />{label('Ластик', 'Eraser')}</label>
          <p>{label('Выберите текстуру и рисуйте на любой поверхности мира.', 'Choose a texture and paint anywhere in the world.')}</p>
          <output>{label('Мазков', 'Strokes')}: {editorTerrainStrokes(state.layout).length}</output>
          <button className="danger" disabled={!editorTerrainStrokes(state.layout).length} onClick={() => { if (confirm(label('Удалить все нарисованные поверхности?', 'Delete all painted terrain?'))) onCommand({ type: 'clear-terrain-paint' }); }}>{label('Очистить нарисованное', 'Clear terrain paint')}</button>
        </div> : state.mode === 'roads' ? <>
          <small>{label('Материал дороги', 'Road material')}</small>
          {roadMaterials.map(material => <button key={material.id} className={state.roadMaterial === material.id ? 'active' : ''} onClick={() => onCommand({ type: 'road-material', material: material.id })}>{material[lang]}</button>)}
          <label>{label('Ширина', 'Width')}<input aria-label={label('Ширина дороги', 'Road width')} type="number" min="16" max="512" step="4" value={state.roadWidth} onChange={event => onCommand({ type: 'road-width', width: Number(event.target.value) })} /></label>
          <p>{label('Кликайте по карте, добавляя контрольные точки.', 'Click the map to add control points.')}</p>
        </> : state.mode === 'water' ? <>
          <small>{label('Тип воды', 'Water type')}</small>
          {waterKinds.map(kind => <button key={kind.id} className={state.waterKind === kind.id ? 'active' : ''} onClick={() => onCommand({ type: 'water-kind', kind: kind.id })}>{kind[lang]}</button>)}
          {state.waterKind === 'river' && <label>{label('Ширина', 'Width')}<input aria-label={label('Ширина воды', 'Water width')} type="number" min="24" max="768" step="4" value={state.waterWidth} onChange={event => onCommand({ type: 'water-width', width: Number(event.target.value) })} /></label>}
          <p>{state.waterKind === 'lake' ? label('Обведите замкнутый контур минимум тремя точками.', 'Trace a closed outline with at least three points.') : label('Кликайте по маршруту реки или ручья.', 'Click along the river or stream route.')}</p>
        </> : <>
          <small>{label('Каталог', 'Catalog')}</small>
          <input className="world-editor-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={label('Поиск объектов', 'Search objects')} />
          {grouped.map(([category, assets]) => <div className="world-editor-group" key={category}><b>{categoryNames[category as keyof typeof categoryNames][lang]}</b>{assets.map(asset => <button key={asset.id} className={state.assetId === asset.id ? 'active' : ''} onClick={() => onCommand({ type: 'asset', assetId: asset.id })}>{asset.name[lang]}</button>)}</div>)}
        </>}
        {(state.mode === 'roads' || state.mode === 'water' || (state.mode === 'animals' && state.animalTool === 'territory-polygon')) && <div className="world-editor-draw-actions">
          <output>{label('Точек', 'Points')}: {state.drawingPoints.length}</output>
          <button disabled={state.drawingPoints.length < drawMinimum} onClick={() => onCommand({ type: 'draw-finish' })}>{label('Завершить', 'Finish')}</button>
          <button disabled={!state.drawingPoints.length} onClick={() => onCommand({ type: 'draw-cancel' })}>{label('Отменить маршрут', 'Cancel route')}</button>
        </div>}
      </aside>
      <aside className="world-editor-properties">
        <small>{label('Свойства', 'Properties')}</small>
        {state.mode === 'animals' ? selectedAnimal && selectedAnimalBehavior ? <AnimalProperties
          lang={lang} speciesName={selectedAsset?.name[lang] ?? label('Животное', 'Animal')} behavior={selectedAnimalBehavior} data={animalData} onCommand={onCommand}
        /> : selectedTerritory ? <>
          <b>{label('Территория', 'Territory')} · {selectedTerritory.id}</b>
          <label>{label('Название', 'Name')}<input value={selectedTerritory.name} onChange={event => onCommand({ type: 'territory-patch', id: selectedTerritory.id, patch: { name: event.target.value } })} /></label>
          {selectedTerritory.shape === 'circle' ? <>
            <label>{label('Радиус', 'Radius')}<input type="number" min="64" max="4096" value={selectedTerritory.radius} onChange={event => onCommand({ type: 'territory-patch', id: selectedTerritory.id, patch: { radius: Number(event.target.value) } })} /></label>
            <label>x<input type="number" value={selectedTerritory.center.x} onChange={event => onCommand({ type: 'territory-patch', id: selectedTerritory.id, patch: { center: { ...selectedTerritory.center, x: Number(event.target.value) } } })} /></label>
            <label>y<input type="number" value={selectedTerritory.center.y} onChange={event => onCommand({ type: 'territory-patch', id: selectedTerritory.id, patch: { center: { ...selectedTerritory.center, y: Number(event.target.value) } } })} /></label>
          </> : <>
            <p>{label('Точек границы', 'Boundary points')}: {selectedTerritory.points.length}</p>
            <div><button onClick={() => onCommand({ type: 'point-add' })}>{label('Добавить точку', 'Add point')}</button><button disabled={state.selectedPointIndex === null} onClick={() => onCommand({ type: 'point-delete' })}>{label('Удалить точку', 'Delete point')}</button></div>
          </>}
          <button className="danger" onClick={() => { if (confirm(label('Удалить территорию? Животные останутся в мире.', 'Delete territory? Animals will remain in the world.'))) onCommand({ type: 'territory-delete', id: selectedTerritory.id }); }}>{label('Удалить территорию', 'Delete territory')}</button>
        </> : selectedGroup ? <>
          <b>{label('Группа', 'Group')} · {selectedGroup.id}</b>
          <label>{label('Название', 'Name')}<input value={selectedGroup.name} onChange={event => onCommand({ type: 'group-patch', id: selectedGroup.id, patch: { name: event.target.value } })} /></label>
          <p>{label('Участники', 'Members')}</p>
          {state.layout.objects.filter(isAnimalObject).map(animal => <label className="world-editor-check" key={animal.id}><input type="checkbox" checked={selectedGroup.animalIds.includes(animal.id)} onChange={() => onCommand({ type: 'group-member-toggle', id: selectedGroup.id, animalId: animal.id })} />{animalData.behaviors.find(behavior => behavior.animalId === animal.id)?.name || animal.id}</label>)}
          <p>{label('Общие территории', 'Shared territories')}</p>
          {animalData.territories.map(territory => <label className="world-editor-check" key={territory.id}><input type="checkbox" checked={selectedGroup.territoryIds.includes(territory.id)} onChange={() => onCommand({ type: 'group-territory-toggle', id: selectedGroup.id, territoryId: territory.id })} />{territory.name}</label>)}
          <button className="danger" onClick={() => { if (confirm(label('Удалить группу?', 'Delete group?'))) onCommand({ type: 'group-delete', id: selectedGroup.id }); }}>{label('Удалить группу', 'Delete group')}</button>
        </> : <p>{label('Разместите или выберите животное, создайте территорию либо группу.', 'Place or select an animal, territory, or group.')}</p> : state.mode === 'transitions' ? <>
          <b>{biomeTransitionMaterials[state.terrainMaterial].name[lang]}</b>
          <p>{label('Круг на земле показывает радиус кисти. Каждый непрерывный мазок отменяется и повторяется целиком.', 'The ground circle previews the brush radius. Each continuous stroke is undone and redone as one action.')}</p>
          <p>{state.brushEraser ? label('Режим: постепенное удаление нарисованного покрытия.', 'Mode: gradually erase painted terrain.') : label('Режим: свободное нанесение выбранной игровой текстуры.', 'Mode: freely paint with the selected game texture.')}</p>
        </> : selectedObject && selectedAsset ? <>
          <b>{selectedAsset.name[lang]}</b>
          {(['x', 'y', 'scale', 'rotation'] as const).map(field => <label key={field}>{field}<input type="number" step={field === 'scale' ? 0.05 : field === 'rotation' ? 0.1 : 1} value={Number(selectedObject[field].toFixed(2))} disabled={field === 'rotation' && !selectedAsset.allowRotation} onChange={event => patchNumber(field, event.target.value)} /></label>)}
          {selectedAsset.source.kind === 'surface' && (['width', 'height'] as const).map(field => <label key={field}>{field}<input type="number" min="32" step="16" value={Math.round(selectedObject[field] ?? selectedAsset.defaultSize?.[field] ?? 32)} onChange={event => patchNumber(field, event.target.value)} /></label>)}
          <p>{selectedAsset.collision ? `${Math.round(selectedAsset.collision.width * selectedObject.scale)} × ${Math.round(selectedAsset.collision.height * selectedObject.scale)}` : label('Без коллизии', 'No collision')}</p>
          {!state.selectedValid && <em>{label('Недопустимое пересечение', 'Invalid overlap')}</em>}
          <div><button onClick={() => onCommand({ type: 'duplicate' })}>{label('Дублировать', 'Duplicate')}</button><button onClick={() => onCommand({ type: 'delete' })}>{label('Удалить', 'Delete')}</button></div>
        </> : selectedRoad ? <>
          <b>{label('Дорога', 'Road')} · {selectedRoad.id}</b>
          <label>{label('Материал', 'Material')}<select value={selectedRoad.material} onChange={event => onCommand({ type: 'road-material', material: event.target.value as EditorRoadMaterial })}>{roadMaterials.map(material => <option key={material.id} value={material.id}>{material[lang]}</option>)}</select></label>
          <label>{label('Ширина', 'Width')}<input type="number" min="16" max="512" value={selectedRoad.width} onChange={event => onCommand({ type: 'road-width', width: Number(event.target.value) })} /></label>
          <p>{label('Контрольных точек', 'Control points')}: {selectedRoad.points.length}</p>
          <div><button onClick={() => onCommand({ type: 'point-add' })}>{label('Добавить точку', 'Add point')}</button><button disabled={state.selectedPointIndex === null} onClick={() => onCommand({ type: 'point-delete' })}>{label('Удалить точку', 'Delete point')}</button></div>
          <button onClick={() => onCommand({ type: 'delete' })}>{label('Удалить дорогу', 'Delete road')}</button>
        </> : selectedWater ? <>
          <b>{selectedWater.kind === 'lake' ? label('Водоём', 'Lake') : label('Река', 'River')} · {selectedWater.id}</b>
          {selectedWater.kind === 'river' && <label>{label('Ширина', 'Width')}<input type="number" min="24" max="768" value={selectedWater.width} onChange={event => onCommand({ type: 'water-width', width: Number(event.target.value) })} /></label>}
          <p>{label('Контрольных точек', 'Control points')}: {selectedWater.points.length}</p>
          <div><button onClick={() => onCommand({ type: 'point-add' })}>{label('Добавить точку', 'Add point')}</button><button disabled={state.selectedPointIndex === null} onClick={() => onCommand({ type: 'point-delete' })}>{label('Удалить точку', 'Delete point')}</button></div>
          <button onClick={() => onCommand({ type: 'delete' })}>{label('Удалить воду', 'Delete water')}</button>
        </> : <p>{label('Выберите объект, дорогу или воду на карте', 'Select an object, road, or water on the map')}</p>}
      </aside>
    </div>
    <footer>
      <button disabled={!state.canUndo} onClick={() => onCommand({ type: 'undo' })}>↶ {label('Отменить', 'Undo')}</button>
      <button disabled={!state.canRedo} onClick={() => onCommand({ type: 'redo' })}>↷ {label('Повторить', 'Redo')}</button>
      <button onClick={() => downloadLayout(state)}>{label('Сохранить JSON', 'Save JSON')}</button>
      <button onClick={() => fileInput.current?.click()}>{label('Загрузить JSON', 'Load JSON')}</button>
      <button className="danger" onClick={() => { if (confirm(label('Удалить все размещённые объекты? Дороги и вода останутся.', 'Delete all placed objects? Roads and water will remain.'))) onCommand({ type: 'clear' }); }}>{label('Очистить объекты', 'Clear Objects')}</button>
      <button className="danger" onClick={() => { if (confirm(label('Очистить объекты, дороги и воду? Нарисованные поверхности останутся.', 'Clear objects, roads, and water? Painted terrain will remain.'))) onCommand({ type: 'clear-world' }); }}>{label('Очистить мир', 'Clear World')}</button>
      <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importFile} />
    </footer>
  </section>;
}
