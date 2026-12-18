import { CELL_WIDTH } from '../config/constants';
import { PLANT_CONFIGS, type PlantConfig, type PlantType } from '../config/plants';
import type { ProjectileKind } from './Projectile';

export interface PlantActionCallbacks {
  onProduceSun: (x: number, y: number, value: number) => void;
  onShoot: (
    row: number,
    x: number,
    y: number,
    damage: number,
    kind: ProjectileKind,
    maxX?: number,
  ) => void;
  onShootThreeLanes: (centerRow: number, x: number, damage: number) => void;
  onExplodeArea: (row: number, col: number, radiusCells: number, damage: number, x: number, y: number) => void;
  onClearGrave: (row: number, col: number, x: number, y: number) => void;
  hasZombieInRowAhead: (row: number, x: number, maxRangePx?: number) => boolean;
  hasZombieAtCell: (row: number, x: number, range: number) => boolean;
  tryDevourZombie: (row: number, x: number, range: number) => boolean;
  tryDragZombieUnderwater: (row: number, x: number, range: number) => boolean;
}

export class Plant {
  public readonly id: number;
  public readonly type: PlantType;
  public readonly config: PlantConfig;
  public readonly row: number;
  public readonly col: number;
  public readonly x: number;
  public readonly y: number;

  public hp: number;
  public maxHp: number;
  public alive = true;
  public age = 0;
  public hitFlash = 0;
  public recoil = 0;

  // 技能计时器
  public actionTimer = 0;
  public pendingBurst = 0;
  public burstTimer = 0;
  public armed = false;
  public armProgress = 0;
  public chewing = false;
  public chewProgress = 0;
  public biteAnim = 0;
  public grown = false;
  public growTimer = 0;
  public bustProgress = 0;

  constructor(id: number, type: PlantType, row: number, col: number, x: number, y: number) {
    this.id = id;
    this.type = type;
    this.config = PLANT_CONFIGS[type];
    this.row = row;
    this.col = col;
    this.x = x;
    this.y = y;
    this.hp = this.config.hp;
    this.maxHp = this.config.hp;

    if (type === 'sunflower') {
      // 首颗阳光更快产出，改善前期节奏
      this.actionTimer = 4.5;
    } else if (type === 'sunshroom') {
      this.actionTimer = 4.2;
      this.growTimer = this.config.growTime ?? 26;
      this.grown = false;
    } else if (
      type === 'peashooter' ||
      type === 'snowpea' ||
      type === 'repeater' ||
      type === 'puffshroom' ||
      type === 'threepeater'
    ) {
      this.actionTimer = 0.4;
    } else if (type === 'potatomine') {
      this.actionTimer = this.config.armTime ?? 10;
      this.armed = false;
    } else if (type === 'cherrybomb') {
      this.actionTimer = this.config.fuseTime ?? 0.9;
    } else if (type === 'gravebuster') {
      this.actionTimer = this.config.bustTime ?? 4.2;
    }
  }

  public takeDamage(amount: number): void {
    if (!this.alive || this.type === 'cherrybomb') return;
    this.hp -= amount;
    this.hitFlash = 0.14;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
    }
  }

  public update(dt: number, cb: PlantActionCallbacks): void {
    if (!this.alive) return;
    this.age += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 5);
    if (this.biteAnim > 0) this.biteAnim = Math.max(0, this.biteAnim - dt);

    switch (this.type) {
      case 'sunflower': {
        this.actionTimer -= dt;
        if (this.actionTimer <= 0) {
          cb.onProduceSun(this.x, this.y, 25);
          this.actionTimer = this.config.sunInterval ?? 11;
          this.recoil = 0.6;
        }
        break;
      }

      case 'sunshroom': {
        if (!this.grown) {
          this.growTimer -= dt;
          if (this.growTimer <= 0) {
            this.grown = true;
            this.recoil = 1;
          }
        }
        this.actionTimer -= dt;
        if (this.actionTimer <= 0) {
          cb.onProduceSun(this.x, this.y, this.grown ? 25 : 15);
          this.actionTimer = this.config.sunInterval ?? 10.5;
          this.recoil = 0.6;
        }
        break;
      }

      case 'puffshroom': {
        this.actionTimer -= dt;
        const maxRangePx = (this.config.maxRangeCells ?? 3.3) * CELL_WIDTH;
        if (this.actionTimer <= 0 && cb.hasZombieInRowAhead(this.row, this.x - 10, maxRangePx)) {
          cb.onShoot(
            this.row,
            this.x + 16,
            this.y + 4,
            this.config.damage ?? 20,
            'spore',
            this.x + maxRangePx + 18,
          );
          this.actionTimer = this.config.attackInterval ?? 1.4;
          this.recoil = 0.85;
        }
        break;
      }

      case 'peashooter':
      case 'snowpea': {
        this.actionTimer -= dt;
        if (this.actionTimer <= 0 && cb.hasZombieInRowAhead(this.row, this.x - 10)) {
          cb.onShoot(
            this.row,
            this.x + 24,
            this.y - 12,
            this.config.damage ?? 22,
            this.type === 'snowpea' ? 'snow' : 'pea',
          );
          this.actionTimer = this.config.attackInterval ?? 1.45;
          this.recoil = 1;
        }
        break;
      }

      case 'repeater': {
        if (this.pendingBurst > 0) {
          this.burstTimer -= dt;
          if (this.burstTimer <= 0) {
            cb.onShoot(this.row, this.x + 24, this.y - 12, this.config.damage ?? 22, 'pea');
            this.pendingBurst--;
            this.recoil = 1;
          }
        }
        this.actionTimer -= dt;
        if (this.actionTimer <= 0 && cb.hasZombieInRowAhead(this.row, this.x - 10)) {
          cb.onShoot(this.row, this.x + 24, this.y - 12, this.config.damage ?? 22, 'pea');
          this.pendingBurst = 1;
          this.burstTimer = 0.18;
          this.actionTimer = this.config.attackInterval ?? 1.45;
          this.recoil = 1;
        }
        break;
      }

      case 'threepeater': {
        this.actionTimer -= dt;
        const hasTarget =
          cb.hasZombieInRowAhead(this.row - 1, this.x - 10) ||
          cb.hasZombieInRowAhead(this.row, this.x - 10) ||
          cb.hasZombieInRowAhead(this.row + 1, this.x - 10);
        if (this.actionTimer <= 0 && hasTarget) {
          cb.onShootThreeLanes(this.row, this.x + 22, this.config.damage ?? 22);
          this.actionTimer = this.config.attackInterval ?? 1.5;
          this.recoil = 1;
        }
        break;
      }

      case 'lilypad':
        // 水路承托底座，无主动行为
        break;

      case 'tanglekelp': {
        if (cb.tryDragZombieUnderwater(this.row, this.x, 54)) {
          this.alive = false;
        }
        break;
      }

      case 'tallnut':
        // 超高血量防御植物，被动阻挡撑杆跳
        break;

      case 'potatomine': {
        if (!this.armed) {
          this.actionTimer -= dt;
          const total = this.config.armTime ?? 10;
          this.armProgress = Math.min(1, 1 - this.actionTimer / total);
          if (this.actionTimer <= 0) {
            this.armed = true;
            this.armProgress = 1;
          }
        } else if (cb.hasZombieAtCell(this.row, this.x, 42)) {
          cb.onExplodeArea(this.row, this.col, 0.75, this.config.damage ?? 1800, this.x, this.y);
          this.alive = false;
        }
        break;
      }

      case 'cherrybomb': {
        this.actionTimer -= dt;
        if (this.actionTimer <= 0) {
          cb.onExplodeArea(this.row, this.col, 1.5, this.config.damage ?? 1800, this.x, this.y);
          this.alive = false;
        }
        break;
      }

      case 'chomper': {
        if (this.chewing) {
          this.actionTimer -= dt;
          const total = this.config.chewTime ?? 20;
          this.chewProgress = Math.min(1, 1 - this.actionTimer / total);
          if (this.actionTimer <= 0) {
            this.chewing = false;
            this.chewProgress = 0;
          }
        } else if (cb.tryDevourZombie(this.row, this.x, 78)) {
          this.chewing = true;
          this.actionTimer = this.config.chewTime ?? 20;
          this.chewProgress = 0;
          this.biteAnim = 0.45;
          this.recoil = 1;
        }
        break;
      }

      case 'gravebuster': {
        this.actionTimer -= dt;
        const total = this.config.bustTime ?? 4.2;
        this.bustProgress = Math.min(1, 1 - this.actionTimer / total);
        if (this.actionTimer <= 0) {
          cb.onClearGrave(this.row, this.col, this.x, this.y);
          this.alive = false;
        }
        break;
      }

      case 'wallnut':
        // 纯防御植物，无需主动定时行为
        break;
    }
  }
}
