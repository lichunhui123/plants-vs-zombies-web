import { describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine';
import { LAWN_X } from '../../config/constants';
import {
  BOWLING_LEVEL_ID,
  ENDLESS_LEVEL_ID,
  NIGHT_START_LEVEL_ID,
  POOL_START_LEVEL_ID,
} from '../../config/levels';

describe('GameEngine 核心逻辑', () => {
  it('开局初始化阳光、除草机与网格状态', () => {
    const engine = new GameEngine();
    engine.startLevel(1);

    expect(engine.state).toBe('PLAYING');
    expect(engine.sunManager.amount).toBe(150);
    expect(engine.mowers.length).toBe(5);
    expect(engine.grid.getAllPlants().length).toBe(0);
  });

  it('种植植物会扣除阳光并进入冷却，同一格子不能重复种植', () => {
    const engine = new GameEngine();
    engine.startLevel(1);

    const ok = engine.tryPlantAt('peashooter', 2, 1);
    expect(ok).toBe(true);
    expect(engine.sunManager.amount).toBe(50);
    expect(engine.cooldowns.peashooter).toBeGreaterThan(0);

    // 同格重复种植失败
    engine.sunManager.amount = 200;
    engine.cooldowns.peashooter = 0;
    expect(engine.tryPlantAt('peashooter', 2, 1)).toBe(false);
  });

  it('寒冰射手攻击僵尸后能造成伤害并施加减速状态', () => {
    const engine = new GameEngine();
    engine.startLevel(2);
    engine.sunManager.amount = 300;
    engine.cooldowns.snowpea = 0;

    expect(engine.tryPlantAt('snowpea', 2, 1)).toBe(true);
    const zombie = engine.spawnZombie('basic', 2);
    zombie.x = LAWN_X + 3 * 88;
    const initialHp = zombie.bodyHp;

    // 推进模拟，直到发射并命中
    for (let i = 0; i < 60; i++) {
      engine.update(0.05);
    }

    expect(zombie.bodyHp).toBeLessThan(initialHp);
    expect(zombie.isChilled).toBe(true);
    expect(zombie.effectiveSpeed).toBeLessThan(zombie.config.speed);
  });

  it('除草机在僵尸逼近左侧时自动触发并消灭整行僵尸', () => {
    const engine = new GameEngine();
    engine.startLevel(1);

    const z1 = engine.spawnZombie('buckethead', 0);
    z1.x = LAWN_X - 8;
    const z2 = engine.spawnZombie('conehead', 0);
    z2.x = LAWN_X + 200;

    for (let i = 0; i < 40; i++) {
      engine.update(0.05);
    }

    expect(z1.alive).toBe(false);
    expect(z2.alive).toBe(false);
    expect(engine.mowers[0].state).not.toBe('idle');
  });

  it('樱桃炸弹可对 3x3 范围内的僵尸造成高额范围伤害', () => {
    const engine = new GameEngine();
    engine.startLevel(4);
    engine.sunManager.amount = 300;
    engine.cooldowns.cherrybomb = 0;

    expect(engine.tryPlantAt('cherrybomb', 2, 4)).toBe(true);
    const center = engine.grid.cellToCenter(2, 4);

    const zNear = engine.spawnZombie('buckethead', 1);
    zNear.x = center.x + 20;
    const zFar = engine.spawnZombie('basic', 4);
    zFar.x = center.x + 250;

    for (let i = 0; i < 25; i++) {
      engine.update(0.05);
    }

    expect(zNear.alive).toBe(false);
    expect(zFar.alive).toBe(true);
  });

  it('食人花能够一口吞噬前方僵尸并进入咀嚼消化状态', () => {
    const engine = new GameEngine();
    engine.startLevel(ENDLESS_LEVEL_ID);
    engine.sunManager.amount = 300;
    engine.cooldowns.chomper = 0;

    expect(engine.tryPlantAt('chomper', 2, 2)).toBe(true);
    const chomper = engine.grid.getPlant(2, 2)!;
    const z = engine.spawnZombie('buckethead', 2);
    z.x = chomper.x + 48;

    engine.update(0.05);

    expect(z.alive).toBe(false);
    expect(chomper.chewing).toBe(true);
  });

  it('撑杆跳僵尸遇到第一株植物时会跃过并失去长杆', () => {
    const engine = new GameEngine();
    engine.startLevel(ENDLESS_LEVEL_ID);
    engine.sunManager.amount = 300;
    engine.cooldowns.wallnut = 0;

    expect(engine.tryPlantAt('wallnut', 1, 4)).toBe(true);
    const nut = engine.grid.getPlant(1, 4)!;
    const vaulter = engine.spawnZombie('polevaulter', 1);
    vaulter.x = nut.x + 28;
    expect(vaulter.hasPole).toBe(true);

    // 触发跃过并完成跳跃
    for (let i = 0; i < 20; i++) {
      engine.update(0.05);
    }

    expect(vaulter.hasPole).toBe(false);
    expect(vaulter.vaulting).toBe(false);
    expect(vaulter.x).toBeLessThan(nut.x);
    expect(nut.hp).toBe(nut.maxHp);
  });

  it('无尽生存模式会持续刷出递进波次且不会自动判胜', () => {
    const engine = new GameEngine();
    engine.startLevel(ENDLESS_LEVEL_ID);
    expect(engine.currentLevel.endless).toBe(true);

    for (let i = 0; i < 160; i++) {
      engine.update(0.05);
    }

    expect(engine.waveManager.endlessWave).toBeGreaterThanOrEqual(1);
    expect(engine.waveManager.isAllSpawned()).toBe(false);
    expect(engine.state).toBe('PLAYING');
  });

  it('黑夜模式不会从天空自然掉落阳光，小喷菇 0 阳光且仅攻击近距僵尸', () => {
    const engine = new GameEngine();
    engine.startLevel(NIGHT_START_LEVEL_ID);

    expect(engine.currentLevel.theme).toBe('night');
    expect(engine.sunManager.skySunEnabled).toBe(false);

    // 推进 20 秒确认天空未掉落任何自然阳光
    for (let i = 0; i < 400; i++) {
      engine.update(0.05);
    }
    expect(engine.sunManager.suns.length).toBe(0);

    // 0 阳光种植小喷菇
    engine.sunManager.amount = 0;
    engine.cooldowns.puffshroom = 0;
    expect(engine.tryPlantAt('puffshroom', 2, 1)).toBe(true);
    const puff = engine.grid.getPlant(2, 1)!;

    // 远处的僵尸不应触发小喷菇射击
    const zFar = engine.spawnZombie('basic', 2);
    zFar.x = puff.x + 420;
    for (let i = 0; i < 15; i++) {
      engine.update(0.05);
    }
    expect(engine.projectiles.length).toBe(0);

    // 进入 3 格内后小喷菇立即发射紫色孢子并命中造成伤害
    zFar.x = puff.x + 150;
    const hpBefore = zFar.bodyHp;
    engine.update(0.05);
    expect(engine.projectiles.some((p) => p.kind === 'spore')).toBe(true);
    for (let i = 0; i < 15; i++) {
      engine.update(0.05);
    }
    expect(zFar.bodyHp).toBeLessThan(hpBefore);
  });

  it('阳光菇初期产出 15 点小阳光，成长后产出 25 点标准阳光', () => {
    const engine = new GameEngine();
    engine.startLevel(NIGHT_START_LEVEL_ID);
    engine.sunManager.amount = 50;
    engine.cooldowns.sunshroom = 0;

    expect(engine.tryPlantAt('sunshroom', 1, 1)).toBe(true);
    expect(engine.sunManager.amount).toBe(25);
    const shroom = engine.grid.getPlant(1, 1)!;
    expect(shroom.grown).toBe(false);

    // 推进 ~5 秒产出第一颗小阳光 (15)
    for (let i = 0; i < 100; i++) {
      engine.update(0.05);
    }
    expect(engine.sunManager.suns.some((s) => s.value === 15)).toBe(true);

    // 推进超过成长时间 (26s) 后成长并产出标准阳光 (25)
    engine.sunManager.suns = [];
    for (let i = 0; i < 650; i++) {
      engine.update(0.05);
    }
    expect(shroom.grown).toBe(true);
    expect(engine.sunManager.suns.some((s) => s.value === 25)).toBe(true);
  });

  it('黑夜墓碑会阻挡普通植物，墓碑吞噬者只能种在墓碑上并将其清除，大波会从墓碑钻出僵尸', () => {
    const engine = new GameEngine();
    engine.startLevel(NIGHT_START_LEVEL_ID);
    const graves = engine.grid.getAllGraves();
    expect(graves.length).toBe(4);

    const g0 = graves[0];
    engine.sunManager.amount = 300;
    engine.cooldowns.peashooter = 0;
    engine.cooldowns.gravebuster = 0;

    // 普通植物不能种在墓碑上
    expect(engine.tryPlantAt('peashooter', g0.row, g0.col)).toBe(false);
    // 墓碑吞噬者不能种在空地上（第 0 列无墓碑）
    expect(engine.tryPlantAt('gravebuster', 0, 0)).toBe(false);
    // 墓碑吞噬者可种在墓碑上
    expect(engine.tryPlantAt('gravebuster', g0.row, g0.col)).toBe(true);

    // 推进 4.5 秒后墓碑被彻底清除且吞噬者消失
    for (let i = 0; i < 95; i++) {
      engine.update(0.05);
    }
    expect(engine.grid.hasGrave(g0.row, g0.col)).toBe(false);
    expect(engine.grid.getPlant(g0.row, g0.col)).toBeNull();

    // 其余 3 座墓碑在大波突袭时钻出 3 只僵尸
    const spawned = engine.eruptGraves();
    expect(spawned).toBe(3);
  });

  it('无尽模式可用植物超过 8 张时会进入选卡阶段，且自动收集阳光开关生效', () => {
    const engine = new GameEngine();
    const enteredSelect = engine.prepareLevel(ENDLESS_LEVEL_ID);
    expect(enteredSelect).toBe(true);
    expect(engine.state).toBe('SEED_SELECT');

    // 自定义 3 张出战卡组开始战斗
    engine.startLevel(ENDLESS_LEVEL_ID, ['sunflower', 'peashooter', 'cherrybomb']);
    expect(engine.state).toBe('PLAYING');
    expect(engine.activeDeck).toEqual(['sunflower', 'peashooter', 'cherrybomb']);

    // 开启自动收集阳光并投放一颗落地阳光
    engine.autoCollectSun = true;
    engine.sunManager.spawnFromPlant(300, 300, 25);
    const sunBefore = engine.sunManager.amount;

    for (let i = 0; i < 45; i++) {
      engine.update(0.05);
    }

    expect(engine.sunManager.amount).toBe(sunBefore + 25);
  });

  it('泳池模式为 6×9 网格，水路需先种荷叶才能叠种陆地植物，且三线射手可三路齐射', () => {
    const engine = new GameEngine();
    engine.startLevel(POOL_START_LEVEL_ID);

    expect(engine.grid.rows).toBe(6);
    expect(engine.mowers.length).toBe(6);
    expect(engine.grid.isWaterRow(2)).toBe(true);
    expect(engine.grid.isWaterRow(3)).toBe(true);
    expect(engine.mowers[2].isAquatic).toBe(true);

    engine.sunManager.amount = 600;
    engine.cooldowns.peashooter = 0;
    engine.cooldowns.lilypad = 0;
    engine.cooldowns.threepeater = 0;

    // 陆地植物不能直接种在水面，荷叶不能种在草地
    expect(engine.tryPlantAt('peashooter', 2, 2)).toBe(false);
    expect(engine.tryPlantAt('lilypad', 0, 2)).toBe(false);

    // 先在水路铺设荷叶，再在荷叶上叠种三线射手
    expect(engine.tryPlantAt('lilypad', 2, 2)).toBe(true);
    expect(engine.tryPlantAt('threepeater', 2, 2)).toBe(true);
    expect(engine.grid.getLilyPad(2, 2)?.type).toBe('lilypad');
    expect(engine.grid.getPlant(2, 2)?.type).toBe('threepeater');

    // 在第 3 行水路刷出一只鸭子救生圈僵尸，触发第 2 行三线射手向 1/2/3 三路齐射
    const ducky = engine.spawnZombie('ducky', 3);
    ducky.x = LAWN_X + 5 * 78;
    expect(ducky.inWater).toBe(true);

    for (let i = 0; i < 15; i++) {
      engine.update(0.05);
    }

    const shotRows = new Set(engine.projectiles.map((p) => p.row));
    expect(shotRows.has(1)).toBe(true);
    expect(shotRows.has(2)).toBe(true);
    expect(shotRows.has(3)).toBe(true);
  });

  it('高坚果可撞停撑杆跳僵尸使其无法翻越，缠绕水草可将水路僵尸直接拖入水底', () => {
    const engine = new GameEngine();
    engine.startLevel(POOL_START_LEVEL_ID, ['tallnut', 'tanglekelp', 'peashooter']);
    engine.sunManager.amount = 500;
    engine.cooldowns.tallnut = 0;
    engine.cooldowns.tanglekelp = 0;

    // 1. 高坚果阻挡撑杆跳
    expect(engine.tryPlantAt('tallnut', 1, 3)).toBe(true);
    const tallnut = engine.grid.getPlant(1, 3)!;
    const vaulter = engine.spawnZombie('polevaulter', 1);
    vaulter.x = tallnut.x + 26;
    expect(vaulter.hasPole).toBe(true);

    engine.update(0.05);
    expect(vaulter.hasPole).toBe(false);
    expect(vaulter.vaulting).toBe(false);
    expect(vaulter.x).toBeGreaterThanOrEqual(tallnut.x);

    // 2. 缠绕水草只能种在水面，遇僵尸直接秒杀
    expect(engine.tryPlantAt('tanglekelp', 0, 3)).toBe(false);
    expect(engine.tryPlantAt('tanglekelp', 2, 4)).toBe(true);
    const kelp = engine.grid.getPlant(2, 4)!;
    const ducky = engine.spawnZombie('ducky', 2);
    ducky.x = kelp.x + 30;

    engine.update(0.05);
    expect(ducky.alive).toBe(false);
    expect(kelp.alive).toBe(false);
  });

  it('击破路障与击杀僵尸时会生成飞出护甲、掉头与倒地物理掉落物', () => {
    const engine = new GameEngine();
    engine.startLevel(1);
    engine.sunManager.amount = 500;
    engine.cooldowns.peashooter = 0;

    expect(engine.tryPlantAt('peashooter', 2, 1)).toBe(true);
    const cone = engine.spawnZombie('conehead', 2);
    cone.x = LAWN_X + 3 * 78;
    cone.armorHp = 10; // 1 颗豌豆即可打飞路障
    cone.bodyHp = 10;  // 同一颗或下一颗即可击杀

    for (let i = 0; i < 40 && cone.alive; i++) {
      engine.update(0.05);
    }

    expect(cone.alive).toBe(false);
    const kinds = new Set(engine.particles.debris.map((d) => d.kind));
    expect(kinds.has('cone')).toBe(true);
    expect(kinds.has('head')).toBe(true);
    expect(kinds.has('body')).toBe(true);
  });

  it('坚果保龄球模式仅允许在红线左侧发球，命中僵尸后斜向弹射并支持爆炸坚果清场', () => {
    const engine = new GameEngine();
    engine.startLevel(BOWLING_LEVEL_ID);

    expect(engine.currentLevel.bowling).toBe(true);
    expect(engine.sunManager.skySunEnabled).toBe(false);

    // 红线右侧（col >= 3）禁止发球
    expect(engine.tryPlantAt('bowlingnut', 2, 4)).toBe(false);
    // 红线左侧发球成功
    expect(engine.tryPlantAt('bowlingnut', 2, 1)).toBe(true);
    expect(engine.bowlingNuts.length).toBe(1);

    const z = engine.spawnZombie('basic', 2);
    z.x = LAWN_X + 3 * 78;

    for (let i = 0; i < 30 && z.alive; i++) {
      engine.update(0.05);
    }

    expect(z.alive).toBe(false);
    expect(engine.bowlingNuts[0].hitCount).toBeGreaterThanOrEqual(1);
    expect(engine.bowlingNuts[0].vy).not.toBe(0);
  });
});
