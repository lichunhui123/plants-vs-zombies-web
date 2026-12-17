import type { PlantType } from './plants';
import type { ZombieType } from './zombies';

export interface WaveSpawn {
  time: number; // 从开局计算的秒数
  type: ZombieType;
  row?: number; // 不指定则随机行 (0-4)
}

export type LevelTheme = 'day' | 'night';

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  theme?: LevelTheme;
  graveCount?: number; // 黑夜关卡初始墓碑数
  initialSun: number;
  unlockedPlants: PlantType[];
  hugeWaveTimes: number[]; // 触发"一大波僵尸正在接近"提示的时间点
  spawns: WaveSpawn[];
  endless?: boolean; // 是否为无尽生存模式
}

export const ENDLESS_LEVEL_ID = 99;
export const NIGHT_START_LEVEL_ID = 6;

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: '第 1 关',
    subtitle: '初入草坪',
    initialSun: 150,
    unlockedPlants: ['sunflower', 'peashooter', 'wallnut'],
    hugeWaveTimes: [68],
    spawns: [
      { time: 9, type: 'basic', row: 2 },
      { time: 20, type: 'basic', row: 1 },
      { time: 30, type: 'basic', row: 3 },
      { time: 39, type: 'basic' },
      { time: 46, type: 'basic' },
      { time: 53, type: 'conehead', row: 2 },
      { time: 60, type: 'basic' },
      // 一大波僵尸
      { time: 70, type: 'flag', row: 2 },
      { time: 72, type: 'basic', row: 0 },
      { time: 73, type: 'basic', row: 4 },
      { time: 75, type: 'conehead', row: 1 },
      { time: 77, type: 'basic', row: 3 },
      { time: 80, type: 'basic', row: 2 },
    ],
  },
  {
    id: 2,
    name: '第 2 关',
    subtitle: '路障来袭',
    initialSun: 150,
    unlockedPlants: ['sunflower', 'peashooter', 'wallnut', 'potatomine', 'snowpea'],
    hugeWaveTimes: [76],
    spawns: [
      { time: 8, type: 'basic', row: 1 },
      { time: 18, type: 'basic', row: 3 },
      { time: 27, type: 'conehead', row: 2 },
      { time: 35, type: 'basic' },
      { time: 42, type: 'basic' },
      { time: 48, type: 'conehead' },
      { time: 55, type: 'basic' },
      { time: 60, type: 'conehead' },
      { time: 66, type: 'basic' },
      { time: 69, type: 'basic' },
      // 一大波僵尸
      { time: 78, type: 'flag', row: 2 },
      { time: 80, type: 'conehead', row: 0 },
      { time: 81, type: 'basic', row: 1 },
      { time: 83, type: 'conehead', row: 3 },
      { time: 85, type: 'basic', row: 4 },
      { time: 87, type: 'conehead', row: 2 },
      { time: 90, type: 'basic' },
      { time: 92, type: 'basic' },
    ],
  },
  {
    id: 3,
    name: '第 3 关',
    subtitle: '寒冰防线',
    initialSun: 175,
    unlockedPlants: ['sunflower', 'peashooter', 'wallnut', 'potatomine', 'snowpea', 'repeater'],
    hugeWaveTimes: [58, 102],
    spawns: [
      { time: 8, type: 'basic' },
      { time: 16, type: 'conehead' },
      { time: 24, type: 'basic' },
      { time: 30, type: 'basic' },
      { time: 36, type: 'conehead' },
      { time: 43, type: 'basic' },
      { time: 49, type: 'buckethead', row: 2 },
      // 第一大波
      { time: 60, type: 'flag', row: 1 },
      { time: 62, type: 'conehead', row: 0 },
      { time: 63, type: 'basic', row: 2 },
      { time: 65, type: 'conehead', row: 3 },
      { time: 67, type: 'basic', row: 4 },
      // 中段压迫
      { time: 78, type: 'buckethead' },
      { time: 84, type: 'conehead' },
      { time: 89, type: 'basic' },
      { time: 93, type: 'conehead' },
      // 最终大波
      { time: 104, type: 'flag', row: 2 },
      { time: 106, type: 'buckethead', row: 1 },
      { time: 107, type: 'conehead', row: 3 },
      { time: 109, type: 'basic', row: 0 },
      { time: 110, type: 'basic', row: 4 },
      { time: 112, type: 'buckethead', row: 2 },
      { time: 115, type: 'conehead' },
    ],
  },
  {
    id: 4,
    name: '第 4 关',
    subtitle: '铁桶风暴',
    initialSun: 200,
    unlockedPlants: [
      'sunflower',
      'peashooter',
      'wallnut',
      'potatomine',
      'snowpea',
      'repeater',
      'chomper',
      'cherrybomb',
    ],
    hugeWaveTimes: [56, 105],
    spawns: [
      { time: 7, type: 'basic' },
      { time: 14, type: 'conehead' },
      { time: 21, type: 'polevaulter', row: 2 },
      { time: 28, type: 'basic' },
      { time: 34, type: 'buckethead' },
      { time: 41, type: 'polevaulter' },
      { time: 46, type: 'basic' },
      { time: 50, type: 'conehead' },
      // 第一大波
      { time: 58, type: 'flag', row: 2 },
      { time: 60, type: 'buckethead', row: 1 },
      { time: 61, type: 'polevaulter', row: 3 },
      { time: 63, type: 'basic', row: 0 },
      { time: 64, type: 'conehead', row: 4 },
      { time: 67, type: 'basic', row: 2 },
      // 中段强攻
      { time: 77, type: 'buckethead' },
      { time: 82, type: 'polevaulter' },
      { time: 87, type: 'buckethead' },
      { time: 92, type: 'basic' },
      { time: 96, type: 'conehead' },
      // 最终大波
      { time: 107, type: 'flag', row: 2 },
      { time: 109, type: 'buckethead', row: 0 },
      { time: 110, type: 'buckethead', row: 4 },
      { time: 112, type: 'polevaulter', row: 1 },
      { time: 113, type: 'conehead', row: 3 },
      { time: 115, type: 'buckethead', row: 2 },
      { time: 118, type: 'basic' },
      { time: 120, type: 'conehead' },
    ],
  },
  {
    id: 5,
    name: '第 5 关',
    subtitle: '后院决战',
    initialSun: 225,
    unlockedPlants: [
      'sunflower',
      'peashooter',
      'wallnut',
      'potatomine',
      'snowpea',
      'repeater',
      'chomper',
      'cherrybomb',
    ],
    hugeWaveTimes: [50, 92, 132],
    spawns: [
      { time: 6, type: 'basic' },
      { time: 12, type: 'conehead' },
      { time: 18, type: 'polevaulter' },
      { time: 24, type: 'buckethead' },
      { time: 30, type: 'basic' },
      { time: 35, type: 'conehead' },
      { time: 40, type: 'buckethead' },
      { time: 44, type: 'polevaulter' },
      // 第一大波
      { time: 52, type: 'flag', row: 1 },
      { time: 54, type: 'buckethead', row: 2 },
      { time: 55, type: 'polevaulter', row: 0 },
      { time: 57, type: 'conehead', row: 3 },
      { time: 58, type: 'basic', row: 4 },
      { time: 61, type: 'buckethead', row: 1 },
      // 第二阶段
      { time: 71, type: 'buckethead' },
      { time: 75, type: 'polevaulter' },
      { time: 80, type: 'buckethead' },
      { time: 84, type: 'conehead' },
      // 第二大波
      { time: 94, type: 'flag', row: 3 },
      { time: 96, type: 'buckethead', row: 0 },
      { time: 97, type: 'buckethead', row: 2 },
      { time: 99, type: 'polevaulter', row: 1 },
      { time: 100, type: 'conehead', row: 4 },
      { time: 103, type: 'buckethead', row: 3 },
      // 终局前奏
      { time: 114, type: 'buckethead' },
      { time: 118, type: 'polevaulter' },
      { time: 122, type: 'buckethead' },
      { time: 126, type: 'conehead' },
      // 最终大波
      { time: 134, type: 'flag', row: 2 },
      { time: 136, type: 'buckethead', row: 0 },
      { time: 137, type: 'polevaulter', row: 1 },
      { time: 138, type: 'buckethead', row: 2 },
      { time: 139, type: 'polevaulter', row: 3 },
      { time: 140, type: 'buckethead', row: 4 },
      { time: 143, type: 'conehead', row: 1 },
      { time: 144, type: 'conehead', row: 3 },
      { time: 146, type: 'basic', row: 0 },
      { time: 147, type: 'basic', row: 4 },
    ],
  },
  {
    id: 6,
    name: '夜 1 关',
    subtitle: '月光初临',
    theme: 'night',
    graveCount: 4,
    initialSun: 75,
    unlockedPlants: [
      'sunshroom',
      'puffshroom',
      'gravebuster',
      'wallnut',
      'potatomine',
      'peashooter',
      'snowpea',
      'chomper',
    ],
    hugeWaveTimes: [68],
    spawns: [
      { time: 10, type: 'basic', row: 2 },
      { time: 20, type: 'basic', row: 1 },
      { time: 29, type: 'basic', row: 3 },
      { time: 37, type: 'conehead', row: 2 },
      { time: 45, type: 'basic' },
      { time: 52, type: 'conehead' },
      { time: 59, type: 'polevaulter', row: 1 },
      // 月下大波
      { time: 70, type: 'flag', row: 2 },
      { time: 72, type: 'basic', row: 0 },
      { time: 73, type: 'conehead', row: 4 },
      { time: 75, type: 'basic', row: 1 },
      { time: 77, type: 'conehead', row: 3 },
      { time: 80, type: 'basic', row: 2 },
    ],
  },
  {
    id: 7,
    name: '夜 2 关',
    subtitle: '暗夜尸潮',
    theme: 'night',
    graveCount: 7,
    initialSun: 100,
    unlockedPlants: [
      'sunshroom',
      'puffshroom',
      'gravebuster',
      'wallnut',
      'potatomine',
      'snowpea',
      'repeater',
      'chomper',
      'cherrybomb',
    ],
    hugeWaveTimes: [56, 102],
    spawns: [
      { time: 8, type: 'basic' },
      { time: 16, type: 'basic' },
      { time: 24, type: 'conehead' },
      { time: 31, type: 'polevaulter' },
      { time: 38, type: 'basic' },
      { time: 44, type: 'buckethead', row: 2 },
      { time: 50, type: 'conehead' },
      // 第一大波
      { time: 58, type: 'flag', row: 1 },
      { time: 60, type: 'conehead', row: 0 },
      { time: 61, type: 'polevaulter', row: 2 },
      { time: 63, type: 'conehead', row: 3 },
      { time: 65, type: 'basic', row: 4 },
      // 暗夜强攻
      { time: 76, type: 'buckethead' },
      { time: 82, type: 'polevaulter' },
      { time: 88, type: 'conehead' },
      { time: 94, type: 'buckethead' },
      // 最终大波
      { time: 104, type: 'flag', row: 2 },
      { time: 106, type: 'buckethead', row: 0 },
      { time: 107, type: 'polevaulter', row: 1 },
      { time: 109, type: 'buckethead', row: 3 },
      { time: 110, type: 'conehead', row: 4 },
      { time: 113, type: 'buckethead', row: 2 },
      { time: 116, type: 'conehead' },
    ],
  },
];

export const ENDLESS_LEVEL: LevelConfig = {
  id: ENDLESS_LEVEL_ID,
  name: '无尽生存',
  subtitle: '极限尸潮挑战',
  initialSun: 250,
  unlockedPlants: [
    'sunflower',
    'sunshroom',
    'puffshroom',
    'peashooter',
    'wallnut',
    'potatomine',
    'snowpea',
    'repeater',
    'chomper',
    'cherrybomb',
    'gravebuster',
  ],
  hugeWaveTimes: [],
  spawns: [],
  endless: true,
};
