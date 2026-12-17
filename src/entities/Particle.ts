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

export class ParticleSystem {
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];

  public clear(): void {
    this.particles = [];
    this.texts = [];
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
