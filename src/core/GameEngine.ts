import {
  CANVAS_WIDTH,
  CELL_WIDTH,
  GRID_ROWS,
  HOUSE_BREACH_X,
  LAWN_X,
  MAX_DECK_SIZE,
  MAX_DELTA_TIME,
  ZOMBIE_SPAWN_X,
  type GameState,
} from '../config/constants';
import {
  BOWLING_LEVEL,
  BOWLING_LEVEL_ID,
  ENDLESS_LEVEL,
  ENDLESS_LEVEL_ID,
  LEVELS,
  type LevelConfig,
} from '../config/levels';
import { PLANT_CONFIGS, type PlantType } from '../config/plants';
import type { ZombieType } from '../config/zombies';
import { BowlingNut } from '../entities/BowlingNut';
import { LawnMower } from '../entities/LawnMower';
import { ParticleSystem } from '../entities/Particle';
import { Plant } from '../entities/Plant';
import { Projectile } from '../entities/Projectile';
import { Zombie } from '../entities/Zombie';
import { AudioManager } from './AudioManager';
import { LawnGrid, type GridCell } from './LawnGrid';
import { SaveManager, type SaveData } from './SaveManager';
import { SunManager } from './SunManager';
import { WaveManager } from './WaveManager';

export interface GameStats {
  levelId: number;
  levelName: string;
  isEndless: boolean;
  endlessWave: number;
  zombiesDefeated: number;
  plantsPlanted: number;
  sunCollected: number;
  elapsedSeconds: number;
}

export interface EngineCallbacks {
  onStateChange?: (state: GameState, stats: GameStats) => void;
  onWaveBanner?: (text: string, isFinal: boolean) => void;
  onHudSync?: () => void;
}

export class GameEngine {
  public readonly grid = new LawnGrid();
  public readonly sunManager = new SunManager();
  public readonly waveManager = new WaveManager();
  public readonly particles = new ParticleSystem();
  public readonly audio = new AudioManager();
  public readonly saveManager = new SaveManager();

  public state: GameState = 'MENU';
  public currentLevel: LevelConfig = LEVELS[0];
  public activeDeck: PlantType[] = [];
  public autoCollectSun = false;
  public saveData: SaveData;

  public zombies: Zombie[] = [];
  public projectiles: Projectile[] = [];
  public bowlingNuts: BowlingNut[] = [];
  public mowers: LawnMower[] = [];

  public selectedPlant: PlantType | null = null;
  public shovelActive = false;
  public hoverCell: GridCell | null = null;
  public mouseX = 0;
  public mouseY = 0;

  public speedMultiplier: 1 | 2 = 1;
  public screenShake = 0;

  // 植物卡牌冷却剩余时间
  public cooldowns: Partial<Record<PlantType, number>> = {};

  // 统计
  public zombiesDefeated = 0;
  public plantsPlanted = 0;

  private nextEntityId = 1;
  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks = {}) {
    this.callbacks = callbacks;
    this.saveData = this.saveManager.load();
    this.autoCollectSun = this.saveData.autoCollectSun;
    this.audio.setSfxVolume(this.saveData.sfxVolume);
    this.audio.setBgmVolume(this.saveData.bgmVolume);
  }

  private resolveLevel(levelId: number): LevelConfig {
    if (levelId === ENDLESS_LEVEL_ID) return ENDLESS_LEVEL;
    if (levelId === BOWLING_LEVEL_ID) return BOWLING_LEVEL;
    return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
  }

  public prepareLevel(levelId: number): boolean {
    const level = this.resolveLevel(levelId);
    this.currentLevel = level;
    // 当可用植物超过卡槽上限时，进入开局自选植物卡槽阶段
    if (level.unlockedPlants.length > MAX_DECK_SIZE) {
      this.activeDeck = level.unlockedPlants.slice(0, MAX_DECK_SIZE);
      this.setState('SEED_SELECT');
      return true;
    }
    this.startLevel(levelId);
    return false;
  }

  public startLevel(levelId: number, customDeck?: PlantType[]): void {
    const level = this.resolveLevel(levelId);
    this.currentLevel = level;
    this.activeDeck =
      customDeck && customDeck.length > 0
        ? customDeck.slice(0, MAX_DECK_SIZE)
        : level.unlockedPlants.slice(0, MAX_DECK_SIZE);

    const rows = level.rows ?? GRID_ROWS;
    const waterRows = level.waterRows ?? [];
    this.grid.configure(rows, waterRows);

    const skySun = level.theme !== 'night' && !level.bowling;
    this.sunManager.reset(level.initialSun, skySun);
    this.waveManager.loadLevel(level);
    this.particles.clear();

    // 黑夜关卡在右侧区域生成随机墓碑障碍物
    if (level.graveCount && level.graveCount > 0) {
      this.spawnInitialGraves(level.graveCount);
    }

    this.zombies = [];
    this.projectiles = [];
    this.bowlingNuts = [];
    this.mowers = Array.from({ length: rows }, (_, row) => {
      const center = this.grid.cellToCenter(row, 0);
      return new LawnMower(row, center.y, this.grid.isWaterRow(row));
    });

    this.cooldowns = {};
    for (const plantType of this.activeDeck) {
      // 樱桃炸弹与坚果墙开局给少量预热，基础植物开局即可直接种
      this.cooldowns[plantType] =
        plantType === 'cherrybomb'
          ? 8
          : plantType === 'wallnut'
            ? 4
            : plantType === 'explodenut'
              ? 5
              : 0;
    }

    this.selectedPlant = level.bowling ? 'bowlingnut' : null;
    this.shovelActive = false;
    this.screenShake = 0;
    this.zombiesDefeated = 0;
    this.plantsPlanted = 0;

    this.setState('PLAYING');
    this.callbacks.onWaveBanner?.(
      level.bowling
        ? '🎳 坚果保龄球 — 在红线左侧滚出坚果，弹射连击消灭僵尸！'
        : `${level.name} · ${level.subtitle} — 准备防守！`,
      false,
    );
    this.callbacks.onHudSync?.();
  }

  public toggleAutoCollectSun(): boolean {
    this.autoCollectSun = !this.autoCollectSun;
    this.saveData = this.saveManager.setAutoCollectSun(this.autoCollectSun);
    this.callbacks.onHudSync?.();
    return this.autoCollectSun;
  }

  public setAudioVolumes(sfxVolume: number, bgmVolume: number): void {
    this.audio.setSfxVolume(sfxVolume);
    this.audio.setBgmVolume(bgmVolume);
    this.saveData = this.saveManager.setAudioVolumes(sfxVolume, bgmVolume);
  }

  public setState(next: GameState): void {
    this.state = next;
    if (next === 'PLAYING') {
      this.audio.startBgm(this.currentLevel.theme ?? 'day');
    } else {
      this.audio.stopBgm();
    }
    this.callbacks.onStateChange?.(next, this.getStats());
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.setState('PAUSED');
    } else if (this.state === 'PAUSED') {
      this.setState('PLAYING');
    }
  }

  public toggleSpeed(): 1 | 2 {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.callbacks.onHudSync?.();
    return this.speedMultiplier;
  }

  public selectPlant(type: PlantType | null): void {
    if (type === null) {
      this.selectedPlant = null;
      this.callbacks.onHudSync?.();
      return;
    }
    if (!this.activeDeck.includes(type)) return;
    if (!this.canSelectPlant(type)) return;
    this.shovelActive = false;
    this.selectedPlant = this.selectedPlant === type ? null : type;
    this.callbacks.onHudSync?.();
  }

  public toggleShovel(): void {
    this.shovelActive = !this.shovelActive;
    if (this.shovelActive) {
      this.selectedPlant = null;
    }
    this.callbacks.onHudSync?.();
  }

  public clearSelection(): void {
    if (this.selectedPlant !== null || this.shovelActive) {
      this.selectedPlant = null;
      this.shovelActive = false;
      this.callbacks.onHudSync?.();
    }
  }

  public canSelectPlant(type: PlantType): boolean {
    const cfg = PLANT_CONFIGS[type];
    const cd = this.cooldowns[type] ?? 0;
    return cd <= 0 && this.sunManager.canAfford(cfg.cost);
  }

  public getCooldownRatio(type: PlantType): number {
    const cfg = PLANT_CONFIGS[type];
    const cd = this.cooldowns[type] ?? 0;
    return cfg.cooldown > 0 ? Math.min(1, cd / cfg.cooldown) : 0;
  }

  public handlePointerMove(x: number, y: number): void {
    this.mouseX = x;
    this.mouseY = y;
    this.hoverCell = this.grid.pixelToCell(x, y);
  }

  public handleCanvasClick(x: number, y: number): void {
    if (this.state !== 'PLAYING') return;

    // 1. 优先尝试收集阳光
    const collectedValue = this.sunManager.tryCollectAt(x, y);
    if (collectedValue > 0) {
      this.audio.playSunCollect();
      this.particles.spawnText(x, y - 10, `+${collectedValue}`, '#ffe066', 18);
      return;
    }

    const cell = this.grid.pixelToCell(x, y);
    if (!cell) {
      this.clearSelection();
      return;
    }

    // 2. 铲子模式：移除植物
    if (this.shovelActive) {
      const removed = this.grid.removePlant(cell.row, cell.col);
      if (removed) {
        this.audio.playShovel();
        this.particles.spawnBurst(removed.x, removed.y + 16, '#8d6e63', 10, 95, 5);
        this.shovelActive = false;
        this.callbacks.onHudSync?.();
      }
      return;
    }

    // 3. 种植模式
    if (this.selectedPlant) {
      this.tryPlantAt(this.selectedPlant, cell.row, cell.col);
    }
  }

  public tryPlantAt(type: PlantType, row: number, col: number): boolean {
    if (type === 'bowlingnut' || type === 'explodenut') {
      if (!this.grid.isInside(row, col) || col > 2) return false;
      if (!this.canSelectPlant(type)) return false;

      const cfg = PLANT_CONFIGS[type];
      const pos = this.grid.cellToCenter(row, col);
      const nut = new BowlingNut(
        this.nextEntityId++,
        pos.x,
        pos.y,
        type === 'explodenut',
      );
      this.bowlingNuts.push(nut);
      this.cooldowns[type] = cfg.cooldown;
      this.plantsPlanted++;
      this.selectedPlant = null;

      this.audio.playPlant();
      this.particles.spawnBurst(pos.x, pos.y + 18, '#8d6e63', 7, 75, 3.5);
      this.callbacks.onHudSync?.();
      return true;
    }

    if (!this.grid.canPlace(row, col, type)) return false;
    if (!this.canSelectPlant(type)) return false;

    const cfg = PLANT_CONFIGS[type];
    if (!this.sunManager.spend(cfg.cost)) return false;

    const pos = this.grid.cellToCenter(row, col);
    const plant = new Plant(this.nextEntityId++, type, row, col, pos.x, pos.y);
    this.grid.placePlant(row, col, plant);

    this.cooldowns[type] = cfg.cooldown;
    this.plantsPlanted++;
    this.selectedPlant = null;

    if (this.grid.isWaterCell(row, col) && (type === 'lilypad' || type === 'tanglekelp')) {
      this.audio.playSplash();
      this.particles.spawnBurst(pos.x, pos.y + 14, '#80deea', 10, 90, 4);
    } else {
      this.audio.playPlant();
      this.particles.spawnBurst(pos.x, pos.y + 22, '#6d4c41', 9, 80, 4);
    }
    this.callbacks.onHudSync?.();
    return true;
  }

  public spawnZombie(type: ZombieType, row: number): Zombie {
    const clampedRow = Math.max(0, Math.min(this.grid.rows - 1, row));
    const center = this.grid.cellToCenter(clampedRow, 0);
    const x = ZOMBIE_SPAWN_X + Math.random() * 24;
    const isWater = this.grid.isWaterRow(clampedRow);
    const zombie = new Zombie(this.nextEntityId++, type, clampedRow, x, center.y, isWater);
    this.zombies.push(zombie);
    return zombie;
  }

  public update(rawDt: number): void {
    if (this.state !== 'PLAYING') return;

    const dt = Math.min(rawDt, MAX_DELTA_TIME) * this.speedMultiplier;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 18);
    }

    // 1. 冷却计时器更新
    for (const key of Object.keys(this.cooldowns) as PlantType[]) {
      const val = this.cooldowns[key];
      if (val !== undefined && val > 0) {
        this.cooldowns[key] = Math.max(0, val - dt);
      }
    }

    // 2. 阳光系统（支持自动收集开关）
    this.sunManager.update(dt, () => {
      this.callbacks.onHudSync?.();
    });
    if (this.autoCollectSun) {
      for (const sun of this.sunManager.suns) {
        if (sun.state === 'resting' && sun.age >= 0.45) {
          const val = this.sunManager.tryCollectAt(sun.x, sun.y);
          if (val > 0) {
            this.audio.playSunCollect();
            this.particles.spawnText(sun.x, sun.y - 10, `+${val}`, '#ffe066', 16);
          }
        }
      }
    }

    // 3. 波次刷怪
    this.waveManager.update(
      dt,
      (ev) => {
        const isFirstZombie = this.zombies.length === 0 && this.zombiesDefeated === 0;
        this.spawnZombie(ev.type, ev.row);
        if (isFirstZombie) {
          this.audio.playZombieGroan();
        }
      },
      (isFinal, customText) => {
        this.audio.playHugeWave();
        this.callbacks.onWaveBanner?.(
          customText ??
            (isFinal ? '⚠️ 最后一大波僵尸正在接近！' : '⚠️ 一大波僵尸正在接近！'),
          isFinal,
        );
        // 黑夜关卡大波来袭时，未清除的墓碑会钻出突袭僵尸
        this.eruptGraves();
      },
    );

    // 4. 更新植物
    const plants = this.grid.getAllPlants();
    for (const plant of plants) {
      plant.update(dt, {
        onProduceSun: (x, y, value) => {
          this.sunManager.spawnFromPlant(x, y, value);
        },
        onShoot: (row, x, y, damage, kind, maxX) => {
          this.projectiles.push(
            new Projectile(this.nextEntityId++, row, x, y, damage, kind, maxX ?? CANVAS_WIDTH + 40),
          );
          this.audio.playShoot(kind === 'snow');
        },
        onShootThreeLanes: (centerRow, x, damage) => {
          const targetRows = [centerRow - 1, centerRow, centerRow + 1].filter(
            (r) => r >= 0 && r < this.grid.rows,
          );
          for (const r of targetRows) {
            const laneY = this.grid.cellToCenter(r, 0).y - 10;
            this.projectiles.push(
              new Projectile(this.nextEntityId++, r, x, laneY, damage, 'pea', CANVAS_WIDTH + 40),
            );
          }
          this.audio.playShoot(false);
        },
        onExplodeArea: (row, col, radiusCells, damage, x, y) => {
          this.triggerExplosion(row, col, radiusCells, damage, x, y);
        },
        onClearGrave: (row, col, x, y) => {
          this.grid.removeGrave(row, col);
          this.audio.playGraveCrumble();
          this.particles.spawnBurst(x, y + 6, '#90a4ae', 16, 125, 5);
          this.particles.spawnText(x, y - 22, '墓碑已清除!', '#cfd8dc', 15);
        },
        hasZombieInRowAhead: (row, x, maxRangePx) =>
          this.zombies.some((z) => {
            if (!z.alive || z.row !== row || z.x < x || z.x > CANVAS_WIDTH + 10) return false;
            return maxRangePx === undefined || z.x - x <= maxRangePx;
          }),
        hasZombieAtCell: (row, x, range) =>
          this.zombies.some(
            (z) => z.alive && !z.vaulting && z.row === row && Math.abs(z.x - x) <= range,
          ),
        tryDevourZombie: (row, x, range) => {
          let target: Zombie | null = null;
          let minDist = Infinity;
          for (const z of this.zombies) {
            if (!z.alive || z.vaulting || z.row !== row) continue;
            const dx = z.x - x;
            if (dx >= -12 && dx <= range && dx < minDist) {
              minDist = dx;
              target = z;
            }
          }
          if (!target) return false;
          target.bodyHp = 0;
          target.armorHp = 0;
          target.alive = false;
          this.handleZombieKilled(target, false);
          this.audio.playDevour();
          this.particles.spawnBurst(target.x, target.y - 10, '#ab47bc', 14, 120, 5);
          this.particles.spawnText(x + 18, target.y - 26, '一口吞噬!', '#e1bee7', 16);
          return true;
        },
        tryDragZombieUnderwater: (row, x, range) => {
          let target: Zombie | null = null;
          let minDist = Infinity;
          for (const z of this.zombies) {
            if (!z.alive || z.vaulting || z.row !== row) continue;
            const dist = Math.abs(z.x - x);
            if (dist <= range && dist < minDist) {
              minDist = dist;
              target = z;
            }
          }
          if (!target) return false;
          target.bodyHp = 0;
          target.armorHp = 0;
          target.alive = false;
          this.handleZombieKilled(target, false);
          this.audio.playSplash();
          this.particles.spawnBurst(target.x, target.y + 4, '#26c6da', 18, 145, 5);
          this.particles.spawnBurst(target.x, target.y + 6, '#1b5e20', 10, 100, 4.5);
          this.particles.spawnText(target.x, target.y - 24, '拖入水底!', '#80deea', 16);
          return true;
        },
      });

      if (!plant.alive) {
        this.grid.removeSpecificPlant(plant);
      }
    }

    // 5. 更新子弹与命中判定
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(dt, CANVAS_WIDTH + 30);

      if (proj.alive) {
        // 找到同排最近碰撞到的僵尸
        let target: Zombie | null = null;
        let minDist = Infinity;
        for (const z of this.zombies) {
          if (!z.alive || z.row !== proj.row) continue;
          const dist = z.x - proj.x;
          if (dist >= -24 && dist <= 22 && dist < minDist) {
            minDist = dist;
            target = z;
          }
        }

        if (target) {
          const hit = target.takeDamage(proj.damage);
          if (proj.isSnow) {
            target.applyChill(4.5);
          }
          proj.alive = false;
          this.audio.playHit(hit.isMetal, hit.isCone);
          this.particles.spawnBurst(
            proj.x,
            proj.y,
            proj.kind === 'snow'
              ? '#81d4fa'
              : proj.kind === 'spore'
                ? '#ce93d8'
                : '#76ff03',
            6,
            85,
            3.5,
          );
          if (hit.armorBroken) {
            if (target.type === 'buckethead' || target.type === 'conehead') {
              this.particles.spawnArmorFlyOff(
                target.type === 'buckethead' ? 'bucket' : 'cone',
                target.x,
                target.y,
              );
            }
            this.particles.spawnBurst(
              target.x,
              target.y - 26,
              target.type === 'buckethead' ? '#90a4ae' : '#ff9800',
              12,
              120,
              5,
            );
          }
          if (!target.alive) {
            this.handleZombieKilled(target);
          }
        }
      }

      if (!proj.alive) {
        this.projectiles.splice(i, 1);
      }
    }

    // 5.5 更新保龄球坚果滚动与弹射连击判定
    const minY = this.grid.lawnY + 12;
    const maxY = this.grid.lawnY + this.grid.lawnHeight - 12;
    for (let i = this.bowlingNuts.length - 1; i >= 0; i--) {
      const nut = this.bowlingNuts[i];
      nut.update(dt, minY, maxY, CANVAS_WIDTH + 45);

      if (nut.alive) {
        for (const z of this.zombies) {
          if (!z.alive || nut.hitZombieIds.has(z.id)) continue;
          const dist = Math.hypot(nut.x - z.x, nut.y - z.y);
          if (dist <= 38) {
            if (nut.explosive) {
              const cell = this.grid.pixelToCell(nut.x, nut.y) ?? { row: z.row, col: 4 };
              this.triggerExplosion(cell.row, cell.col, 1.5, 1800, nut.x, nut.y);
              nut.alive = false;
              break;
            } else {
              nut.hitZombieIds.add(z.id);
              const hit = z.takeDamage(380);
              if (hit.armorBroken && (z.type === 'buckethead' || z.type === 'conehead')) {
                this.particles.spawnArmorFlyOff(
                  z.type === 'buckethead' ? 'bucket' : 'cone',
                  z.x,
                  z.y,
                );
              }
              if (!z.alive) {
                this.handleZombieKilled(z);
              }
              nut.bounceAfterHit(minY, maxY);
              this.audio.playBowlingStrike(nut.hitCount);
              this.particles.spawnBurst(z.x, z.y - 6, '#ffe082', 9, 120, 4);
              if (nut.hitCount >= 4) {
                this.particles.spawnText(nut.x, nut.y - 28, '🎳 全中 STRIKE!', '#ffeb3b', 19);
              } else if (nut.hitCount >= 2) {
                this.particles.spawnText(nut.x, nut.y - 24, `🎳 ${nut.hitCount}连击!`, '#ffe082', 16);
              }
              break;
            }
          }
        }
      }

      if (!nut.alive) {
        this.bowlingNuts.splice(i, 1);
      }
    }

    // 6. 更新僵尸与啃食 / 除草机触发 / 失败判定
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (!z.alive) {
        this.zombies.splice(i, 1);
        continue;
      }

      z.updateTimers(dt);

      // 撑杆跳空中越障状态
      if (z.vaulting) {
        z.updateVault(dt);
        continue;
      }

      // 检查前方是否有植物可啃食（或撑杆跃过；高坚果可阻挡翻越！）
      const targetPlant = this.findPlantToEat(z);
      if (targetPlant) {
        if (z.hasPole) {
          if (targetPlant.type === 'tallnut') {
            // 高坚果直接撞停撑杆跳僵尸并打掉长杆
            z.hasPole = false;
            this.audio.playHit(false, true);
            this.particles.spawnBurst(targetPlant.x + 16, targetPlant.y - 12, '#ffe082', 10, 105, 4);
            this.particles.spawnText(targetPlant.x, targetPlant.y - 36, '撞停!', '#ffe082', 16);
          } else {
            z.startVault(targetPlant.x);
            this.audio.playVault();
            this.particles.spawnText(z.x, z.y - 42, '撑杆跃过!', '#ce93d8', 14);
            this.particles.spawnBurst(z.x, z.y + 18, '#bcaaa4', 8, 80, 3.5);
            continue;
          }
        }
        z.eating = true;
        targetPlant.takeDamage(z.effectiveEatDps * dt);
        this.audio.playChomp();
        if (!targetPlant.alive) {
          this.grid.removeSpecificPlant(targetPlant);
          this.particles.spawnBurst(targetPlant.x, targetPlant.y, '#66bb6a', 10, 90, 4);
        }
      } else {
        z.eating = false;
        z.x -= z.effectiveSpeed * dt;
      }

      // 触发同排除草机
      const mower = this.mowers[z.row];
      if (mower && mower.state === 'idle' && z.x <= LAWN_X - 6) {
        mower.trigger();
        this.audio.playMower();
        this.particles.spawnText(mower.x + 10, mower.y - 24, '除草机出动!', '#ff7043', 16);
      }

      // 突破屋门判定失败
      if (z.x <= HOUSE_BREACH_X) {
        if (this.currentLevel.endless) {
          this.saveData = this.saveManager.recordEndlessBest(
            this.waveManager.endlessWave,
            this.zombiesDefeated,
          );
          this.saveData = this.saveManager.addLeaderboardEntry({
            levelName: `${this.currentLevel.name}`,
            isEndless: true,
            victory: false,
            wave: this.waveManager.endlessWave,
            zombiesDefeated: this.zombiesDefeated,
            sunCollected: this.sunManager.totalCollected,
            elapsedSeconds: Math.floor(this.waveManager.getElapsed()),
          });
        }
        this.audio.playGameOver();
        this.setState('GAME_OVER');
        return;
      }
    }

    // 7. 更新除草机横扫僵尸
    for (const mower of this.mowers) {
      if (mower.state !== 'active') continue;
      mower.update(dt);
      for (const z of this.zombies) {
        if (!z.alive || z.row !== mower.row) continue;
        if (Math.abs(z.x - mower.x) <= 36) {
          z.bodyHp = 0;
          z.armorHp = 0;
          z.alive = false;
          this.handleZombieKilled(z);
        }
      }
    }

    // 清理已死亡僵尸
    this.zombies = this.zombies.filter((z) => z.alive);

    // 8. 粒子更新
    this.particles.update(dt);

    // 9. 胜利判定：所有波次刷完且场上无存活僵尸
    if (this.waveManager.isAllSpawned() && this.zombies.length === 0) {
      if (!this.currentLevel.bowling) {
        this.saveData = this.saveManager.markLevelCompleted(
          this.currentLevel.id,
          LEVELS.length,
        );
      }
      this.saveData = this.saveManager.addLeaderboardEntry({
        levelName: `${this.currentLevel.name} · ${this.currentLevel.subtitle}`,
        isEndless: false,
        victory: true,
        wave: Math.max(1, this.currentLevel.hugeWaveTimes.length),
        zombiesDefeated: this.zombiesDefeated,
        sunCollected: this.sunManager.totalCollected,
        elapsedSeconds: Math.floor(this.waveManager.getElapsed()),
      });
      this.audio.playVictory();
      this.setState('VICTORY');
      return;
    }

    this.callbacks.onHudSync?.();
  }

  private spawnInitialGraves(count: number): void {
    const candidates: { row: number; col: number }[] = [];
    for (let r = 0; r < this.grid.rows; r++) {
      if (this.grid.isWaterRow(r)) continue;
      for (let c = 4; c < 9; c++) {
        candidates.push({ row: r, col: c });
      }
    }
    // Fisher-Yates 洗牌随机放置墓碑
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const target = Math.min(count, candidates.length);
    for (let i = 0; i < target; i++) {
      this.grid.placeGrave(candidates[i].row, candidates[i].col);
    }
  }

  public eruptGraves(): number {
    const graves = this.grid.getAllGraves();
    let spawned = 0;
    for (const g of graves) {
      // 正在被墓碑吞噬者啃咬的墓碑不会钻出僵尸
      if (this.grid.getPlant(g.row, g.col)?.type === 'gravebuster') continue;
      const center = this.grid.cellToCenter(g.row, g.col);
      const zType: ZombieType = Math.random() < 0.35 ? 'conehead' : 'basic';
      const z = new Zombie(this.nextEntityId++, zType, g.row, center.x, center.y);
      this.zombies.push(z);
      this.particles.spawnBurst(center.x, center.y + 12, '#78909c', 12, 110, 4.5);
      this.particles.spawnText(center.x, center.y - 28, '墓碑突袭!', '#b0bec5', 14);
      spawned++;
    }
    return spawned;
  }

  private findPlantToEat(zombie: Zombie): Plant | null {
    // 僵尸嘴部略偏左侧，优先啃食荷叶上的植物，再啃食荷叶
    for (let col = 0; col < 9; col++) {
      const plant = this.grid.getTargetPlant(zombie.row, col);
      if (!plant || !plant.alive || plant.type === 'cherrybomb') continue;
      const dx = zombie.x - plant.x;
      if (dx >= -14 && dx <= 38) {
        return plant;
      }
    }
    return null;
  }

  private triggerExplosion(
    row: number,
    col: number,
    radiusCells: number,
    damage: number,
    x: number,
    y: number,
  ): void {
    this.audio.playExplosion();
    this.particles.spawnExplosion(x, y);
    this.screenShake = radiusCells > 1 ? 8 : 5;

    const maxDx = radiusCells * CELL_WIDTH;
    const maxDy = radiusCells * this.grid.cellHeight;

    for (const z of this.zombies) {
      if (!z.alive) continue;
      const dx = Math.abs(z.x - x);
      const dy = Math.abs(z.y - y);
      if (dx <= maxDx && dy <= maxDy) {
        z.takeDamage(damage);
        if (!z.alive) {
          this.handleZombieKilled(z);
        }
      }
    }
    // 清除自己所在格子
    this.grid.removePlant(row, col);
  }

  private handleZombieKilled(zombie: Zombie, spawnDeathDebris = true): void {
    this.zombiesDefeated++;
    if (spawnDeathDebris) {
      this.particles.spawnZombieDeath(
        zombie.x,
        zombie.y,
        zombie.isChilled,
        zombie.type === 'polevaulter',
      );
    }
    this.particles.spawnBurst(zombie.x, zombie.y - 10, '#689f38', 10, 105, 4.5);
  }

  public getStats(): GameStats {
    return {
      levelId: this.currentLevel.id,
      levelName: `${this.currentLevel.name} · ${this.currentLevel.subtitle}`,
      isEndless: Boolean(this.currentLevel.endless),
      endlessWave: this.waveManager.endlessWave,
      zombiesDefeated: this.zombiesDefeated,
      plantsPlanted: this.plantsPlanted,
      sunCollected: this.sunManager.totalCollected,
      elapsedSeconds: Math.floor(this.waveManager.getElapsed()),
    };
  }
}
