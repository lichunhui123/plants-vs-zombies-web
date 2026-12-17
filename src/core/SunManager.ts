import {
  LAWN_HEIGHT,
  LAWN_WIDTH,
  LAWN_X,
  LAWN_Y,
  SKY_SUN_INTERVAL,
  SUN_LIFETIME,
  SUN_VALUE,
} from '../config/constants';

export interface SunOrb {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  value: number;
  age: number;
  radius: number;
  state: 'falling' | 'popping' | 'resting' | 'collecting';
  flightTime: number;
  flightDuration: number;
  collectStartX: number;
  collectStartY: number;
  collectProgress: number;
  rotation: number;
}

export class SunManager {
  private nextId = 1;
  private skyTimer = 3.5;
  public suns: SunOrb[] = [];
  public amount = 150;
  public totalCollected = 0;
  public skySunEnabled = true;

  private readonly bankTargetX = 68;
  private readonly bankTargetY = -12;

  public reset(initialSun: number, skySunEnabled = true): void {
    this.suns = [];
    this.amount = initialSun;
    this.totalCollected = 0;
    this.skySunEnabled = skySunEnabled;
    this.skyTimer = 3.5;
  }

  public canAfford(cost: number): boolean {
    return this.amount >= cost;
  }

  public spend(cost: number): boolean {
    if (this.amount < cost) return false;
    this.amount -= cost;
    return true;
  }

  public spawnSkySun(): void {
    const x = LAWN_X + 50 + Math.random() * (LAWN_WIDTH - 100);
    const targetY = LAWN_Y + 60 + Math.random() * (LAWN_HEIGHT - 100);
    this.suns.push({
      id: this.nextId++,
      x,
      y: -25,
      startX: x,
      startY: -25,
      targetX: x,
      targetY,
      value: SUN_VALUE,
      age: 0,
      radius: 26,
      state: 'falling',
      flightTime: 0,
      flightDuration: 2.2 + Math.random() * 0.8,
      collectStartX: 0,
      collectStartY: 0,
      collectProgress: 0,
      rotation: Math.random() * Math.PI * 2,
    });
  }

  public spawnFromPlant(originX: number, originY: number, value = SUN_VALUE): void {
    const offsetX = (Math.random() - 0.5) * 58;
    const offsetY = 18 + Math.random() * 18;
    this.suns.push({
      id: this.nextId++,
      x: originX,
      y: originY - 16,
      startX: originX,
      startY: originY - 16,
      targetX: originX + offsetX,
      targetY: originY + offsetY,
      value,
      age: 0,
      radius: value < SUN_VALUE ? 19 : 25,
      state: 'popping',
      flightTime: 0,
      flightDuration: 0.65,
      collectStartX: 0,
      collectStartY: 0,
      collectProgress: 0,
      rotation: 0,
    });
  }

  public tryCollectAt(x: number, y: number): number {
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const sun = this.suns[i];
      if (sun.state === 'collecting') continue;
      const dx = x - sun.x;
      const dy = y - sun.y;
      const hitRadius = sun.radius + 14;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        sun.state = 'collecting';
        sun.collectStartX = sun.x;
        sun.collectStartY = sun.y;
        sun.collectProgress = 0;
        return sun.value;
      }
    }
    return 0;
  }

  public update(dt: number, onCollected?: (amount: number) => void): void {
    if (this.skySunEnabled) {
      this.skyTimer -= dt;
      if (this.skyTimer <= 0) {
        this.spawnSkySun();
        this.skyTimer = SKY_SUN_INTERVAL;
      }
    }

    for (let i = this.suns.length - 1; i >= 0; i--) {
      const sun = this.suns[i];
      sun.rotation += dt * 1.1;

      if (sun.state === 'falling') {
        sun.flightTime += dt;
        const t = Math.min(1, sun.flightTime / sun.flightDuration);
        sun.y = sun.startY + (sun.targetY - sun.startY) * t;
        if (t >= 1) {
          sun.state = 'resting';
        }
      } else if (sun.state === 'popping') {
        sun.flightTime += dt;
        const t = Math.min(1, sun.flightTime / sun.flightDuration);
        const arc = Math.sin(t * Math.PI) * 38;
        sun.x = sun.startX + (sun.targetX - sun.startX) * t;
        sun.y = sun.startY + (sun.targetY - sun.startY) * t - arc;
        if (t >= 1) {
          sun.x = sun.targetX;
          sun.y = sun.targetY;
          sun.state = 'resting';
        }
      } else if (sun.state === 'resting') {
        sun.age += dt;
        if (sun.age >= SUN_LIFETIME) {
          this.suns.splice(i, 1);
        }
      } else if (sun.state === 'collecting') {
        sun.collectProgress += dt / 0.36;
        const t = Math.min(1, sun.collectProgress);
        const ease = 1 - Math.pow(1 - t, 3);
        sun.x = sun.collectStartX + (this.bankTargetX - sun.collectStartX) * ease;
        sun.y = sun.collectStartY + (this.bankTargetY - sun.collectStartY) * ease;
        if (t >= 1) {
          this.amount += sun.value;
          this.totalCollected += sun.value;
          onCollected?.(sun.value);
          this.suns.splice(i, 1);
        }
      }
    }
  }
}
