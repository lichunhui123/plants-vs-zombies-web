export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  fontSize: number;
}

export type DebrisKind = 'cone' | 'bucket' | 'head' | 'body';

export interface DebrisPiece {
  kind: DebrisKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  groundY: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  gravity: number;
  chilled: boolean;
  isVaulter: boolean;
}

export class ParticleSystem {
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];
  public debris: DebrisPiece[] = [];

  public clear(): void {
    this.particles = [];
    this.texts = [];
    this.debris = [];
  }

  public spawnBurst(
    x: number,
    y: number,
    color: string,
    count = 8,
    speed = 110,
    size = 4,
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.8) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 25,
        size: size * (0.65 + Math.random() * 0.6),
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 280,
      });
    }
  }

  public spawnExplosion(x: number, y: number): void {
    const colors = ['#ff5722', '#ff9800', '#ffeb3b', '#4e342e'];
    for (let i = 0; i < 34; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = 50 + Math.random() * 220;
      const life = 0.45 + Math.random() * 0.45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 40,
        size: 5 + Math.random() * 9,
        color: colors[i % colors.length],
        life,
        maxLife: life,
        gravity: 160,
      });
    }
    this.spawnText(x, y - 10, 'BOOM!', '#ffeb3b', 24);
  }

  /** 护甲（路障/铁桶）被打飞的抛物线旋转掉落特效 */
  public spawnArmorFlyOff(kind: 'cone' | 'bucket', x: number, y: number): void {
    this.debris.push({
      kind,
      x,
      y: y - 34,
      vx: 65 + Math.random() * 55,
      vy: -175 - Math.random() * 50,
      groundY: y + 26,
      rotation: 0,
      vRot: 7.5 + Math.random() * 4,
      life: 1.15,
      maxLife: 1.15,
      gravity: 560,
      chilled: false,
      isVaulter: false,
    });
  }

  /** 僵尸被击杀时的掉头弹出 + 身体向后倒地特效 */
  public spawnZombieDeath(
    x: number,
    y: number,
    chilled: boolean,
    isVaulter: boolean,
  ): void {
    // 僵尸头向后上方抛物线飞出并弹跳
    this.debris.push({
      kind: 'head',
      x: x - 2,
      y: y - 26,
      vx: 45 + Math.random() * 45,
      vy: -165 - Math.random() * 40,
      groundY: y + 24,
      rotation: 0,
      vRot: 6 + Math.random() * 3.5,
      life: 1.15,
      maxLife: 1.15,
      gravity: 540,
      chilled,
      isVaulter,
    });

    // 无头躯干向后倒地
    this.debris.push({
      kind: 'body',
      x,
      y: y + 22,
      vx: 14,
      vy: 0,
      groundY: y + 22,
      rotation: 0,
      vRot: 3.1,
      life: 1.05,
      maxLife: 1.05,
      gravity: 0,
      chilled,
      isVaulter,
    });
  }

  public spawnText(
    x: number,
    y: number,
    text: string,
    color: string,
    fontSize = 16,
  ): void {
    this.texts.push({
      x,
      y,
      vy: -38,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      fontSize,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }

      if (d.kind === 'body') {
        // 身体向后倾倒至 90 度（PI/2）后平躺渐隐
        d.rotation = Math.min(Math.PI / 2, d.rotation + d.vRot * dt);
        d.x += d.vx * dt * Math.max(0, 1 - d.rotation / (Math.PI / 2));
      } else {
        d.vy += d.gravity * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rotation += d.vRot * dt;
        if (d.y >= d.groundY) {
          d.y = d.groundY;
          d.vy = -Math.abs(d.vy) * 0.36;
          d.vx *= 0.62;
          d.vRot *= 0.55;
        }
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
    }
  }
}
