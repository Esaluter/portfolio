import type { assetsConfig } from './assets.config';

export type AnimalTypeId =
  | 'fox' | 'bear' | 'blackCat' | 'deer' | 'dog' | 'eagle' | 'fox02'
  | 'gingerCat' | 'littleRaccoon' | 'owl' | 'raccoon' | 'scorpion' | 'whiteGrayCat' | 'wolf';
export type AnimalAnimationId = 'idle' | 'walk' | 'run' | 'sit' | 'sleep' | 'perched' | 'takeoff' | 'flying' | 'landing';

export type AnimalAnimationConfig = {
  texture: keyof typeof assetsConfig.animals;
  startFrame?: number;
  frameCount: number;
  frameRate: number;
  repeat: number;
};

export type AnimalTypeConfig = {
  kind: 'ground' | 'bird';
  frame: { width: number; height: number };
  defaultAnimation: AnimalAnimationId;
  animations: Partial<Record<AnimalAnimationId, AnimalAnimationConfig>>;
  behavior: {
    walkSpeed: number; runSpeed: number; detectionRadius: number;
    fearfulness: number; curiosity: number; activity: number;
  };
  flight?: { chance: number; height: number; minRestMs: number; maxRestMs: number };
};

export const animalSimulationConfig = {
  activeDistance: 1800,
  releaseDistanceMultiplier: 1.55,
  reactionCooldownMs: 1400,
  stuckTimeoutMs: 4200,
  residentRadius: 480,
  targetAttempts: 18,
} as const;

const sheetAnimation = (
  texture: keyof typeof assetsConfig.animals,
  columns: number,
  row: number,
  frameRate: number,
  repeat = -1,
  frameCount = columns,
): AnimalAnimationConfig => ({ texture, startFrame: row * columns, frameCount, frameRate, repeat });

const groundAnimal = (
  texture: keyof typeof assetsConfig.animals,
  columns: number,
  rows: { idle: number; walk: number; run: number; sit: number; sleep: number },
  behavior: AnimalTypeConfig['behavior'],
  frameCounts: Partial<Record<'idle' | 'walk' | 'run' | 'sit' | 'sleep', number>> = {},
): AnimalTypeConfig => ({
  kind: 'ground', frame: { width: 192, height: 192 }, defaultAnimation: 'idle', behavior,
  animations: {
    idle: sheetAnimation(texture, columns, rows.idle, 4, -1, frameCounts.idle),
    walk: sheetAnimation(texture, columns, rows.walk, 8, -1, frameCounts.walk),
    run: sheetAnimation(texture, columns, rows.run, 11, -1, frameCounts.run),
    sit: sheetAnimation(texture, columns, rows.sit, 5, -1, frameCounts.sit),
    sleep: sheetAnimation(texture, columns, rows.sleep, 3, -1, frameCounts.sleep),
  },
});

const birdAnimal = (
  texture: keyof typeof assetsConfig.animals,
  columns: number,
  rows: { perched: number; idle: number; takeoff: number; flying: number; landing: number },
  behavior: AnimalTypeConfig['behavior'],
  flight: NonNullable<AnimalTypeConfig['flight']>,
  frameCounts: Partial<Record<'perched' | 'idle' | 'takeoff' | 'flying' | 'landing', number>> = {},
): AnimalTypeConfig => ({
  kind: 'bird', frame: { width: 192, height: 192 }, defaultAnimation: 'perched', behavior, flight,
  animations: {
    perched: sheetAnimation(texture, columns, rows.perched, 3, -1, frameCounts.perched),
    idle: sheetAnimation(texture, columns, rows.idle, 4, -1, frameCounts.idle),
    takeoff: sheetAnimation(texture, columns, rows.takeoff, 8, 0, frameCounts.takeoff),
    flying: sheetAnimation(texture, columns, rows.flying, 10, -1, frameCounts.flying),
    landing: sheetAnimation(texture, columns, rows.landing, 7, 0, frameCounts.landing),
  },
});

export const animalTypesConfig = {
  fox: {
    kind: 'ground', frame: { width: 220, height: 150 }, defaultAnimation: 'idle',
    animations: {
      idle: { texture: 'fox-idle', frameCount: 7, frameRate: 4, repeat: -1 },
      walk: { texture: 'fox-walk', frameCount: 8, frameRate: 8, repeat: -1 },
      run: { texture: 'fox-run', frameCount: 8, frameRate: 11, repeat: -1 },
      sit: { texture: 'fox-sit', frameCount: 6, frameRate: 5, repeat: 0 },
      sleep: { texture: 'fox-sleep', frameCount: 7, frameRate: 3, repeat: -1 },
    },
    behavior: { walkSpeed: 82, runSpeed: 185, detectionRadius: 360, fearfulness: 68, curiosity: 42, activity: 58 },
  },
  bear: groundAnimal('sprint029-bear', 8, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 7 }, { walkSpeed: 48, runSpeed: 108, detectionRadius: 390, fearfulness: 18, curiosity: 24, activity: 24 }),
  blackCat: groundAnimal('sprint029-black-cat', 8, { idle: 0, walk: 1, run: 2, sit: 4, sleep: 7 }, { walkSpeed: 68, runSpeed: 158, detectionRadius: 320, fearfulness: 72, curiosity: 34, activity: 46 }),
  deer: groundAnimal('sprint029-deer', 8, { idle: 0, walk: 1, run: 2, sit: 4, sleep: 5 }, { walkSpeed: 76, runSpeed: 205, detectionRadius: 520, fearfulness: 82, curiosity: 18, activity: 45 }, { walk: 7, run: 7, sit: 7, sleep: 7 }),
  dog: groundAnimal('sprint029-dog', 8, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 6 }, { walkSpeed: 92, runSpeed: 225, detectionRadius: 390, fearfulness: 24, curiosity: 78, activity: 82 }, { run: 7 }),
  eagle: birdAnimal('sprint029-eagle', 9, { perched: 0, idle: 1, takeoff: 3, flying: 5, landing: 7 }, { walkSpeed: 105, runSpeed: 185, detectionRadius: 440, fearfulness: 38, curiosity: 22, activity: 18 }, { chance: 0.14, height: 145, minRestMs: 9000, maxRestMs: 18000 }, { perched: 8, idle: 8, takeoff: 8, flying: 9, landing: 8 }),
  fox02: groundAnimal('sprint029-fox-02', 7, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 4 }, { walkSpeed: 86, runSpeed: 190, detectionRadius: 365, fearfulness: 64, curiosity: 48, activity: 62 }),
  gingerCat: groundAnimal('sprint029-ginger-cat', 7, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 6 }, { walkSpeed: 78, runSpeed: 174, detectionRadius: 330, fearfulness: 38, curiosity: 76, activity: 69 }),
  littleRaccoon: groundAnimal('sprint029-little-raccoon', 7, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 6 }, { walkSpeed: 88, runSpeed: 198, detectionRadius: 310, fearfulness: 48, curiosity: 84, activity: 78 }),
  owl: birdAnimal('sprint029-owl', 8, { perched: 0, idle: 1, takeoff: 2, flying: 4, landing: 5 }, { walkSpeed: 82, runSpeed: 145, detectionRadius: 360, fearfulness: 44, curiosity: 26, activity: 12 }, { chance: 0.1, height: 115, minRestMs: 11000, maxRestMs: 22000 }),
  raccoon: groundAnimal('sprint029-raccoon', 7, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 6 }, { walkSpeed: 62, runSpeed: 132, detectionRadius: 340, fearfulness: 45, curiosity: 58, activity: 42 }),
  scorpion: groundAnimal('sprint029-scorpion', 8, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 7 }, { walkSpeed: 42, runSpeed: 82, detectionRadius: 245, fearfulness: 55, curiosity: 20, activity: 32 }),
  whiteGrayCat: groundAnimal('sprint029-white-gray-cat', 8, { idle: 0, walk: 1, run: 2, sit: 4, sleep: 7 }, { walkSpeed: 64, runSpeed: 142, detectionRadius: 310, fearfulness: 42, curiosity: 44, activity: 30 }),
  wolf: groundAnimal('sprint029-wolf', 7, { idle: 0, walk: 1, run: 2, sit: 3, sleep: 5 }, { walkSpeed: 78, runSpeed: 215, detectionRadius: 520, fearfulness: 34, curiosity: 32, activity: 58 }),
} satisfies Record<AnimalTypeId, AnimalTypeConfig>;

export const animalAnimationKey = (type: AnimalTypeId, animation: AnimalAnimationId) =>
  `world-editor-animal-${type}-${animation}`;
