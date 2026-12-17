export type ZombieType = 'basic' | 'conehead' | 'buckethead' | 'flag' | 'polevaulter';

export interface ZombieConfig {
  type: ZombieType;
  name: string;
  bodyHp: number;
  armorHp: number;
  speed: number; // 像素/秒
  runSpeed?: number; // 持杆奔跑速度
  eatDps: number; // 每秒啃食伤害
  accentColor: string;
  summary: string;
  description: string;
}

export const ZOMBIE_ORDER: ZombieType[] = [
  'basic',
  'flag',
  'conehead',
  'polevaulter',
  'buckethead',
];

export const ZOMBIE_CONFIGS: Record<ZombieType, ZombieConfig> = {
  basic: {
    type: 'basic',
    name: '普通僵尸',
    bodyHp: 200,
    armorHp: 0,
    speed: 14,
    eatDps: 85,
    accentColor: '#7d9b6f',
    summary: '标准草坪入侵者',
    description: '行动缓慢但成群结队，单一豌豆射手即可轻松阻击。',
  },
  flag: {
    type: 'flag',
    name: '旗帜僵尸',
    bodyHp: 220,
    armorHp: 0,
    speed: 18,
    eatDps: 90,
    accentColor: '#d9534f',
    summary: '大波尸潮先锋',
    description: '高举红旗引领大波僵尸来袭，移动速度比普通僵尸更快。',
  },
  conehead: {
    type: 'conehead',
    name: '路障僵尸',
    bodyHp: 200,
    armorHp: 340,
    speed: 13.5,
    eatDps: 90,
    accentColor: '#f58220',
    summary: '中等护甲前排',
    description: '头戴塑料路障提供额外防护，建议配合坚果墙或寒冰射手处理。',
  },
  buckethead: {
    type: 'buckethead',
    name: '铁桶僵尸',
    bodyHp: 200,
    armorHp: 900,
    speed: 13,
    eatDps: 100,
    accentColor: '#7a8a99',
    summary: '重装高甲精英',
    description: '铁桶能抵挡大量豌豆伤害，使用双发射手、土豆雷或樱桃炸弹可高效消灭。',
  },
  polevaulter: {
    type: 'polevaulter',
    name: '撑杆跳僵尸',
    bodyHp: 340,
    armorHp: 0,
    speed: 14,
    runSpeed: 30,
    eatDps: 95,
    accentColor: '#ab47bc',
    summary: '疾跑并跃过首个植物',
    description: '手持长杆高速冲刺，遇到第一株植物时会优雅撑杆跃过，落地后失去长杆变为常规移速。',
  },
};
