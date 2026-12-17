export type ProjectileKind = 'pea' | 'snow' | 'spore';

export class Projectile {
  public readonly id: number;
  public readonly row: number;
  public readonly damage: number;
  public readonly kind: ProjectileKind;
  public readonly speed: number;
  public readonly radius: number;
  public readonly maxX: number;

  public x: number;
  public y: number;
  public alive = true;

  constructor(
    id: number,
    row: number,
    x: number,
    y: number,
    damage: number,
    kind: ProjectileKind = 'pea',
    maxX = 1200,
  ) {
    this.id = id;
    this.row = row;
    this.x = x;
    this.y = y;
    this.damage = damage;
    this.kind = kind;
    this.speed = kind === 'spore' ? 320 : 360;
    this.radius = kind === 'spore' ? 7 : 9;
    this.maxX = maxX;
  }

  public get isSnow(): boolean {
    return this.kind === 'snow';
  }

  public update(dt: number, worldMaxX: number): void {
    if (!this.alive) return;
    this.x += this.speed * dt;
    if (this.x > Math.min(this.maxX, worldMaxX)) {
      this.alive = false;
    }
  }
}
