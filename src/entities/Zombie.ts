import { ZOMBIE_CONFIGS, type ZombieConfig, type ZombieType } from '../config/zombies';

export class Zombie {
  public readonly id: number;
  public readonly type: ZombieType;
  public readonly config: ZombieConfig;
  public readonly row: number;

  public x: number;
  public y: number;
  public bodyHp: number;
  public maxBodyHp: number;
  public armorHp: number;
  public maxArmorHp: number;

  public alive = true;
  public eating = false;
  public chillTimer = 0;
  public hitFlash = 0;
  public walkPhase = Math.random() * Math.PI * 2;
  public eatPhase = 0;
  public inWater = false;

  // 撑杆跳专属状态
  public hasPole = false;
  public vaulting = false;
  public vaultProgress = 0;
  public vaultStartX = 0;
  public vaultTargetX = 0;
  public jumpHeight = 0;

  constructor(
    id: number,
    type: ZombieType,
    row: number,
    x: number,
    y: number,
    inWater = false,
  ) {
    this.id = id;
    this.type = type;
    this.config = ZOMBIE_CONFIGS[type];
    this.row = row;
    this.x = x;
    this.y = y;
    this.inWater = inWater || type === 'ducky';
    this.bodyHp = this.config.bodyHp;
    this.maxBodyHp = this.config.bodyHp;
    this.armorHp = this.config.armorHp;
    this.maxArmorHp = this.config.armorHp;
    this.hasPole = type === 'polevaulter';
  }

  public get isChilled(): boolean {
    return this.chillTimer > 0;
  }

  public get totalHp(): number {
    return this.bodyHp + this.armorHp;
  }

  public get maxTotalHp(): number {
    return this.maxBodyHp + this.maxArmorHp;
  }

  public get effectiveSpeed(): number {
    const base = this.hasPole && this.config.runSpeed ? this.config.runSpeed : this.config.speed;
    return base * (this.isChilled ? 0.5 : 1);
  }

  public startVault(plantX: number): void {
    if (!this.hasPole || this.vaulting) return;
    this.hasPole = false;
    this.vaulting = true;
    this.eating = false;
    this.vaultProgress = 0;
    this.vaultStartX = this.x;
    this.vaultTargetX = plantX - 46;
    this.jumpHeight = 0;
  }

  public updateVault(dt: number): void {
    if (!this.vaulting) return;
    const duration = this.isChilled ? 0.9 : 0.62;
    this.vaultProgress = Math.min(1, this.vaultProgress + dt / duration);
    const t = this.vaultProgress;
    this.x = this.vaultStartX + (this.vaultTargetX - this.vaultStartX) * t;
    this.jumpHeight = Math.sin(t * Math.PI) * 58;
    if (t >= 1) {
      this.vaulting = false;
      this.jumpHeight = 0;
    }
  }

  public get effectiveEatDps(): number {
    return this.config.eatDps * (this.isChilled ? 0.5 : 1);
  }

  public applyChill(duration = 4.5): void {
    this.chillTimer = Math.max(this.chillTimer, duration);
  }

  /**
   * 受到伤害，返回是否命中了金属/护甲以及护甲是否刚刚破碎
   */
  public takeDamage(amount: number): {
    hitArmor: boolean;
    armorBroken: boolean;
    isMetal: boolean;
    isCone: boolean;
  } {
    if (!this.alive) {
      return { hitArmor: false, armorBroken: false, isMetal: false, isCone: false };
    }
    this.hitFlash = 0.11;

    let remaining = amount;
    let hitArmor = false;
    let armorBroken = false;
    const isMetal = this.type === 'buckethead' && this.armorHp > 0;
    const isCone = this.type === 'conehead' && this.armorHp > 0;

    if (this.armorHp > 0) {
      hitArmor = true;
      const absorbed = Math.min(this.armorHp, remaining);
      this.armorHp -= absorbed;
      remaining -= absorbed;
      if (this.armorHp <= 0) {
        this.armorHp = 0;
        armorBroken = true;
      }
    }

    if (remaining > 0) {
      this.bodyHp -= remaining;
      if (this.bodyHp <= 0) {
        this.bodyHp = 0;
        this.alive = false;
      }
    }

    return { hitArmor, armorBroken, isMetal, isCone };
  }

  public updateTimers(dt: number): void {
    if (this.chillTimer > 0) this.chillTimer = Math.max(0, this.chillTimer - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    const speedFactor = this.isChilled ? 0.5 : 1;
    if (this.eating) {
      this.eatPhase += dt * 6.5 * speedFactor;
    } else {
      this.walkPhase += dt * 3.8 * speedFactor;
    }
  }
}
