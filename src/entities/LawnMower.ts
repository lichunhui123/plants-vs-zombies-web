import { CANVAS_WIDTH, MOWER_IDLE_X } from '../config/constants';

export class LawnMower {
  public readonly row: number;
  public x: number;
  public readonly y: number;
  public readonly isAquatic: boolean;
  public state: 'idle' | 'active' | 'used' = 'idle';
  public readonly speed = 460;
  public wheelPhase = 0;

  constructor(row: number, y: number, isAquatic = false) {
    this.row = row;
    this.x = MOWER_IDLE_X;
    this.y = y;
    this.isAquatic = isAquatic;
  }

  public trigger(): void {
    if (this.state === 'idle') {
      this.state = 'active';
    }
  }

  public update(dt: number): void {
    if (this.state !== 'active') return;
    this.x += this.speed * dt;
    this.wheelPhase += dt * 20;
    if (this.x > CANVAS_WIDTH + 60) {
      this.state = 'used';
    }
  }
}
