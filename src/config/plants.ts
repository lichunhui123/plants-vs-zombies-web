export type PlantType =
  | 'sunflower'
  | 'peashooter'
  | 'wallnut'
  | 'tallnut'
  | 'snowpea'
  | 'repeater'
  | 'potatomine'
  | 'cherrybomb'
  | 'chomper'
  | 'puffshroom'
  | 'sunshroom'
  | 'gravebuster'
  | 'lilypad'
  | 'tanglekelp'
  | 'threepeater'
  | 'bowlingnut'
  | 'explodenut';

export interface PlantConfig {
  type: PlantType;
  name: string;
  cost: number;
  cooldown: number; // 秒
  hp: number;
  attackInterval?: number; // 秒
  damage?: number;
  maxRangeCells?: number; // 射程上限（格数，不填为整行）
  sunInterval?: number; // 秒
  growTime?: number; // 阳光菇成长时间
  armTime?: number; // 土豆雷准备时间
  fuseTime?: number; // 樱桃炸弹引爆时间
  chewTime?: number; // 食人花消化时间
  bustTime?: number; // 墓碑吞噬者清除耗时
  aquatic?: boolean; // 仅可种在水路
  shortcut: string;
  accentColor: string;
  summary: string;
  description: string;
}

export const PLANT_ORDER: PlantType[] = [
  'sunflower',
  'sunshroom',
  'puffshroom',
  'lilypad',
  'tanglekelp',
  'gravebuster',
  'peashooter',
  'wallnut',
  'tallnut',
  'potatomine',
  'snowpea',
  'repeater',
  'threepeater',
  'chomper',
  'cherrybomb',
];

export const PLANT_CONFIGS: Record<PlantType, PlantConfig> = {
  sunflower: {
    type: 'sunflower',
    name: '向日葵',
    cost: 50,
    cooldown: 6.5,
    hp: 300,
    sunInterval: 11,
    shortcut: '1',
    accentColor: '#f5b82e',
    summary: '周期产出阳光',
    description: '经济核心。每隔一段时间生产 25 点阳光，开局优先种植可快速建立防线。',
  },
  peashooter: {
    type: 'peashooter',
    name: '豌豆射手',
    cost: 100,
    cooldown: 6.5,
    hp: 300,
    attackInterval: 1.45,
    damage: 22,
    shortcut: '2',
    accentColor: '#4caf50',
    summary: '发射常规豌豆',
    description: '最可靠的基础防线。当同行出现僵尸时，持续发射豌豆造成稳定单体伤害。',
  },
  wallnut: {
    type: 'wallnut',
    name: '坚果墙',
    cost: 50,
    cooldown: 16,
    hp: 3200,
    shortcut: '3',
    accentColor: '#b57b42',
    summary: '高血量前排盾牌',
    description: '坚硬的外壳可以长时间阻挡僵尸前进，为后排射手争取宝贵输出时间。',
  },
  tallnut: {
    type: 'tallnut',
    name: '高坚果',
    cost: 125,
    cooldown: 24,
    hp: 6500,
    shortcut: 'H',
    accentColor: '#8d5524',
    summary: '超高血量并阻挡撑杆跳',
    description: '高大厚重的终极防线！血量超过坚果墙两倍，且能直接撞停撑杆跳僵尸使其无法翻越。',
  },
  potatomine: {
    type: 'potatomine',
    name: '土豆雷',
    cost: 25,
    cooldown: 18,
    hp: 260,
    armTime: 10,
    damage: 1800,
    shortcut: '4',
    accentColor: '#c48b5c',
    summary: '低费延时地雷',
    description: '埋地准备 10 秒后破土待命，僵尸踩中后引发强力单格爆炸，性价比极高。',
  },
  snowpea: {
    type: 'snowpea',
    name: '寒冰射手',
    cost: 175,
    cooldown: 7.5,
    hp: 300,
    attackInterval: 1.45,
    damage: 22,
    shortcut: '5',
    accentColor: '#4cc3f7',
    summary: '减速控制射手',
    description: '发射寒冰豌豆，命中后使僵尸移速和啃食速度降低 50%，持续 4.5 秒。',
  },
  repeater: {
    type: 'repeater',
    name: '双发射手',
    cost: 200,
    cooldown: 7.5,
    hp: 300,
    attackInterval: 1.45,
    damage: 22,
    shortcut: '6',
    accentColor: '#2e8b57',
    summary: '每次连发两颗豌豆',
    description: '火力翻倍的进阶射手，单格提供双倍输出，专门克制高血量路障与铁桶僵尸。',
  },
  cherrybomb: {
    type: 'cherrybomb',
    name: '樱桃炸弹',
    cost: 150,
    cooldown: 28,
    hp: 9999,
    fuseTime: 0.9,
    damage: 1800,
    shortcut: '8',
    accentColor: '#e53935',
    summary: '3×3 范围瞬爆清场',
    description: '放下后短暂蓄力，瞬间引爆周围 3×3 网格内的所有僵尸，危急时刻的救场神器。',
  },
  chomper: {
    type: 'chomper',
    name: '食人花',
    cost: 150,
    cooldown: 7.5,
    hp: 340,
    chewTime: 20,
    shortcut: '7',
    accentColor: '#8e24aa',
    summary: '一口吞噬整只僵尸',
    description: '能直接将前方一格内的僵尸整只吞下（无视护甲），但吞噬后需要咀嚼消化 20 秒，期间较脆弱。',
  },
  puffshroom: {
    type: 'puffshroom',
    name: '小喷菇',
    cost: 0,
    cooldown: 5.5,
    hp: 260,
    attackInterval: 1.4,
    damage: 20,
    maxRangeCells: 3.3,
    shortcut: '9',
    accentColor: '#9c27b0',
    summary: '0 阳光短距孢子射手',
    description: '黑夜模式开局神卡！无需任何阳光即可种植，向 3 格内的近距僵尸持续发射紫色孢子。',
  },
  sunshroom: {
    type: 'sunshroom',
    name: '阳光菇',
    cost: 25,
    cooldown: 6.5,
    hp: 280,
    sunInterval: 10.5,
    growTime: 26,
    shortcut: '0',
    accentColor: '#ffd54f',
    summary: '低费成长型产阳光',
    description: '只需 25 阳光即可种植。初期产出 15 点小阳光，26 秒成长后每次产出 25 点标准阳光。',
  },
  gravebuster: {
    type: 'gravebuster',
    name: '墓碑吞噬者',
    cost: 75,
    cooldown: 7.5,
    hp: 320,
    bustTime: 4.2,
    shortcut: 'G',
    accentColor: '#6d5e53',
    summary: '清除黑夜草坪墓碑',
    description: '只能种植在墓碑上！用 4.2 秒将墓碑彻底啃碎清除，腾出草坪空间并阻止大波尸潮从墓碑钻出。',
  },
  lilypad: {
    type: 'lilypad',
    name: '荷叶',
    cost: 25,
    cooldown: 5.5,
    hp: 300,
    aquatic: true,
    shortcut: 'L',
    accentColor: '#26a69a',
    summary: '水路种植底座',
    description: '泳池模式必备！只能放置在水面上，铺设后即可在荷叶上方种植任意陆地植物。',
  },
  tanglekelp: {
    type: 'tanglekelp',
    name: '缠绕水草',
    cost: 25,
    cooldown: 22,
    hp: 300,
    aquatic: true,
    shortcut: 'K',
    accentColor: '#1b5e20',
    summary: '水路瞬杀拖入水底',
    description: '泳池专属一次性水生陷阱！无需荷叶直接种在水面，遇水路僵尸立刻将其拖入水底秒杀。',
  },
  threepeater: {
    type: 'threepeater',
    name: '三线射手',
    cost: 325,
    cooldown: 7.5,
    hp: 300,
    attackInterval: 1.5,
    damage: 22,
    shortcut: 'T',
    accentColor: '#43a047',
    summary: '同时向三行发射豌豆',
    description: '泳池防线核心主力！当自身及上下相邻三行任意一路出现僵尸时，同时向三条战线齐射豌豆。',
  },
  bowlingnut: {
    type: 'bowlingnut',
    name: '保龄球坚果',
    cost: 0,
    cooldown: 1.5,
    hp: 9999,
    damage: 380,
    shortcut: '1',
    accentColor: '#c68b4e',
    summary: '滚动撞击并斜向弹射连击',
    description: '坚果保龄球小游戏专属！在红线左侧滚出后高速撞飞僵尸，命中后斜向反弹可连续收割多路僵尸。',
  },
  explodenut: {
    type: 'explodenut',
    name: '爆炸坚果',
    cost: 0,
    cooldown: 6.5,
    hp: 9999,
    damage: 1800,
    shortcut: '2',
    accentColor: '#e53935',
    summary: '滚动触碰引发 3×3 大爆炸',
    description: '通体火红的保龄球王牌！滚出后一旦碰到僵尸立刻引爆周围 3×3 范围内的所有敌人。',
  },
};
