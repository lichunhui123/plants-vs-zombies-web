export class BowlingNut {
  public readonly id: number;
  public readonly explosive: boolean;
  public readonly radius = 24;

  public x: number;
  public y: number;
  public vx = 320;
  public vy = 0;
  public rotation = 0;
  public alive = true;
  public hitCount = 0;
  public hitZombieIds = new Set<number>();

  constructor(id: number, x: number, y: number, explosive = false) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.explosive = explosive;
  }

  public bounceAfterHit(minY: number, maxY: number): void {
    this.hitCount++;
    if (this.vy === 0) {
      // 首次命中后依据位置朝空间更宽的上下方向 45 度弹射
      const midY = (minY + maxY) / 2;
      this.vy = this.y < midY ? 235 : -235;
    } else {
      this.vy = -this.vy;
    }
    // 弹射略微加速，连击感更爽
    this.vx = Math.min(390, this.vx + 12);
  }

  public update(dt: number, minY: number, maxY: number, maxX: number): void {
    if (!this.alive) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rotation += dt * 11;

    // 撞击草坪上下边界反弹
    if (this.y - this.radius < minY) {
      this.y = minY + this.radius;
      this.vy = Math.abs(this.vy);
    } else if (this.y + this.radius > maxY) {
      this.y = maxY - this.radius;
      this.vy = -Math.abs(this.vy);
    }

    if (this.x > maxX) {
      this.alive = false;
    }
  }
}
