import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CELL_WIDTH,
  GRID_COLS,
  LAWN_WIDTH,
  LAWN_X,
} from '../config/constants';
import type { GameEngine } from '../core/GameEngine';
import type { SunOrb } from '../core/SunManager';
import type { BowlingNut } from '../entities/BowlingNut';
import type { LawnMower } from '../entities/LawnMower';
import type { Projectile } from '../entities/Projectile';
import { drawPlantEntity, drawPlantSprite } from './PlantSprites';
import { drawZombieEntity } from './ZombieSprites';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private animClock = 0;
  private dayBgImage: HTMLImageElement;
  private dayBgReady = false;
  private nightBgImage: HTMLImageElement;
  private nightBgReady = false;
  private poolBgImage: HTMLImageElement;
  private poolBgReady = false;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to initialize 2D canvas context');
    }
    this.ctx = context;

    const baseUrl = import.meta.env.BASE_URL ?? './';
    this.dayBgImage = new Image();
    this.dayBgImage.onload = () => {
      this.dayBgReady = true;
    };
    this.dayBgImage.src = `${baseUrl}assets/lawn-bg.jpg`;

    this.nightBgImage = new Image();
    this.nightBgImage.onload = () => {
      this.nightBgReady = true;
    };
    this.nightBgImage.src = `${baseUrl}assets/lawn-night-bg.jpg`;

    this.poolBgImage = new Image();
    this.poolBgImage.onload = () => {
      this.poolBgReady = true;
    };
    this.poolBgImage.src = `${baseUrl}assets/lawn-pool-bg.jpg`;
  }

  public render(engine: GameEngine, dt: number): void {
    this.animClock += dt;
    const ctx = this.ctx;
    ctx.save();

    // 爆炸屏幕震动
    if (engine.screenShake > 0) {
      const dx = (Math.random() - 0.5) * engine.screenShake * 1.4;
      const dy = (Math.random() - 0.5) * engine.screenShake * 1.4;
      ctx.translate(dx, dy);
    }

    const theme = engine.currentLevel.theme ?? 'day';
    this.drawBackground(ctx, engine, theme);
    this.drawHoverFeedback(ctx, engine);

    // 按行由上到下分层绘制（实现自然景深遮挡，兼容 5 行与 6 行泳池）
    for (let row = 0; row < engine.grid.rows; row++) {
      // 除草机 / 泳池清洁车
      const mower = engine.mowers[row];
      if (mower && mower.state !== 'used') {
        this.drawMower(ctx, mower);
      }

      // 该行墓碑、荷叶底座与上层植物
      for (let col = 0; col < GRID_COLS; col++) {
        if (engine.grid.hasGrave(row, col)) {
          const center = engine.grid.cellToCenter(row, col);
          this.drawGrave(ctx, center.x, center.y);
        }
        const pad = engine.grid.getLilyPad(row, col);
        if (pad) {
          drawPlantEntity(ctx, pad);
        }
        const plant = engine.grid.getPlant(row, col);
        if (plant) {
          drawPlantEntity(ctx, plant);
        }
      }

      // 该行僵尸（按 x 从小到大排序）
      const rowZombies = engine.zombies
        .filter((z) => z.row === row && z.alive)
        .sort((a, b) => a.x - b.x);
      for (const z of rowZombies) {
        drawZombieEntity(ctx, z);
      }

      // 该行子弹
      for (const p of engine.projectiles) {
        if (p.row === row && p.alive) {
          this.drawProjectile(ctx, p);
        }
      }
    }

    // 物理掉落物（路障/铁桶飞出、僵尸掉头与倒地）、保龄球坚果与粒子特效
    for (const nut of engine.bowlingNuts) {
      this.drawBowlingNut(ctx, nut);
    }
    this.drawDebris(ctx, engine);
    this.drawParticles(ctx, engine);

    // 阳光球（最上层，便于点击辨识）
    for (const sun of engine.sunManager.suns) {
      this.drawSun(ctx, sun);
    }

    // 飘字
    this.drawFloatingTexts(ctx, engine);

    // 铲子跟随光标
    if (engine.state === 'PLAYING' && engine.shovelActive) {
      ctx.save();
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⛏️', engine.mouseX + 8, engine.mouseY - 8);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBackground(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    theme: 'day' | 'night' | 'pool',
  ): void {
    const isNight = theme === 'night';
    const isPool = theme === 'pool';
    const activeBg = isNight
      ? this.nightBgImage
      : isPool
        ? this.poolBgImage
        : this.dayBgImage;
    const activeReady = isNight
      ? this.nightBgReady
      : isPool
        ? this.poolBgReady
        : this.dayBgReady;

    const { rows, lawnY, cellHeight, lawnHeight } = engine.grid;

    if (activeReady) {
      ctx.drawImage(activeBg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // 叠加柔和战术网格，确保种植落点清晰可辨
      for (let r = 0; r < rows; r++) {
        const water = engine.grid.isWaterRow(r);
        for (let c = 0; c < GRID_COLS; c++) {
          const x = LAWN_X + c * CELL_WIDTH;
          const y = lawnY + r * cellHeight;
          const isEven = (r + c) % 2 === 0;
          if (water) {
            ctx.fillStyle = isEven
              ? 'rgba(178, 235, 242, 0.08)'
              : 'rgba(0, 96, 100, 0.09)';
          } else {
            ctx.fillStyle = isNight
              ? isEven
                ? 'rgba(180, 210, 255, 0.05)'
                : 'rgba(10, 18, 45, 0.11)'
              : isEven
                ? 'rgba(255, 255, 255, 0.06)'
                : 'rgba(0, 40, 0, 0.08)';
          }
          ctx.fillRect(x, y, CELL_WIDTH, cellHeight);
        }
      }
      ctx.strokeStyle = isNight
        ? 'rgba(144, 202, 249, 0.2)'
        : isPool
          ? 'rgba(178, 235, 242, 0.28)'
          : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(LAWN_X, lawnY, LAWN_WIDTH, lawnHeight);
    } else {
      // 矢量兜底背景（支持昼/夜/泳池配色）
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      if (isNight) {
        bgGrad.addColorStop(0, '#131d3b');
        bgGrad.addColorStop(0.2, '#1d2d4a');
        bgGrad.addColorStop(1, '#152538');
      } else {
        bgGrad.addColorStop(0, '#3a6b35');
        bgGrad.addColorStop(0.12, '#4b833f');
        bgGrad.addColorStop(1, '#396832');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.fillStyle = isNight ? '#546070' : '#c4b49a';
      ctx.fillRect(0, lawnY - 8, LAWN_X, lawnHeight + 16);
      ctx.fillStyle = isNight ? '#343d4d' : '#7b6852';
      ctx.fillRect(LAWN_X + LAWN_WIDTH, lawnY - 6, CANVAS_WIDTH - (LAWN_X + LAWN_WIDTH), lawnHeight + 12);

      for (let r = 0; r < rows; r++) {
        const water = engine.grid.isWaterRow(r);
        for (let c = 0; c < GRID_COLS; c++) {
          const x = LAWN_X + c * CELL_WIDTH;
          const y = lawnY + r * cellHeight;
          const isEven = (r + c) % 2 === 0;
          if (water) {
            ctx.fillStyle = isEven ? '#29b6f6' : '#039be5';
          } else {
            ctx.fillStyle = isNight
              ? isEven
                ? '#2e5753'
                : '#244744'
              : isEven
                ? '#7bc652'
                : '#68b343';
          }
          ctx.fillRect(x, y, CELL_WIDTH, cellHeight);
        }
      }

      ctx.strokeStyle = isNight ? '#1b3536' : '#2d5a27';
      ctx.lineWidth = 4;
      ctx.strokeRect(LAWN_X, lawnY, LAWN_WIDTH, lawnHeight);
    }

    // 泳池水面波光粼粼动效
    if (isPool) {
      ctx.save();
      for (let r = 0; r < rows; r++) {
        if (!engine.grid.isWaterRow(r)) continue;
        const baseY = lawnY + r * cellHeight;
        for (let i = 0; i < 6; i++) {
          const sx =
            LAWN_X +
            ((i * 124 + this.animClock * (18 + (r % 2) * 8)) % (LAWN_WIDTH - 40)) +
            16;
          const sy = baseY + 18 + ((i * 17) % (cellHeight - 28));
          const alpha = 0.25 + Math.sin(this.animClock * 3 + i * 1.5) * 0.16;
          ctx.fillStyle = `rgba(224, 247, 250, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 16, 2.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 坚果保龄球模式：在第 3 列绘制经典红色犯规发球线
    if (engine.currentLevel.bowling) {
      const foulX = LAWN_X + 3 * CELL_WIDTH;
      ctx.save();
      ctx.strokeStyle = 'rgba(229, 57, 53, 0.88)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.moveTo(foulX, lawnY);
      ctx.lineTo(foulX, lawnY + lawnHeight);
      ctx.stroke();
      ctx.restore();
    }

    // 氛围微光：白天阳光微尘 / 黑夜萤火虫
    ctx.save();
    const moteCount = isNight ? 14 : 8;
    for (let i = 0; i < moteCount; i++) {
      const px = ((i * 117 + this.animClock * (isNight ? 14 : 10 + i * 1.5)) % LAWN_WIDTH) + LAWN_X;
      const py = lawnY + 35 + ((i * 61 + Math.sin(this.animClock * (isNight ? 1.5 : 0.9) + i) * 32) % (lawnHeight - 55));
      const alpha = isNight
        ? 0.35 + Math.sin(this.animClock * 3.5 + i * 2.1) * 0.3
        : 0.16 + Math.sin(this.animClock * 2.2 + i * 1.7) * 0.1;
      ctx.fillStyle = isNight
        ? `rgba(198, 255, 110, ${Math.max(0.05, alpha).toFixed(2)})`
        : `rgba(255, 249, 196, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, isNight ? 2.8 : 2.4 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHoverFeedback(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    if (engine.state !== 'PLAYING' || !engine.hoverCell) return;
    const { row, col } = engine.hoverCell;
    const { lawnY, cellHeight, lawnHeight } = engine.grid;
    const x = LAWN_X + col * CELL_WIDTH;
    const y = lawnY + row * cellHeight;

    if (engine.shovelActive) {
      const hasPlant = engine.grid.getTargetPlant(row, col) !== null;
      ctx.fillStyle = hasPlant ? 'rgba(239, 83, 80, 0.35)' : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(x, y, CELL_WIDTH, cellHeight);
      ctx.strokeStyle = hasPlant ? '#ff5252' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, CELL_WIDTH - 4, cellHeight - 4);
      return;
    }

    if (engine.selectedPlant) {
      const isBowling =
        engine.selectedPlant === 'bowlingnut' || engine.selectedPlant === 'explodenut';
      const canPlace = isBowling
        ? col <= 2
        : engine.grid.canPlace(row, col, engine.selectedPlant);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(LAWN_X, y, LAWN_WIDTH, cellHeight);
      ctx.fillRect(x, lawnY, CELL_WIDTH, lawnHeight);

      ctx.fillStyle = canPlace ? 'rgba(255, 241, 118, 0.28)' : 'rgba(239, 83, 80, 0.32)';
      ctx.fillRect(x, y, CELL_WIDTH, cellHeight);

      if (canPlace) {
        const center = engine.grid.cellToCenter(row, col);
        drawPlantSprite(ctx, engine.selectedPlant, center.x, center.y, this.animClock, {
          alpha: 0.58,
        });
      }
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, CELL_WIDTH - 4, cellHeight - 4);
    }
  }

  private drawGrave(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y + 6);

    // 底部土堆阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // 石碑主体
    ctx.fillStyle = '#78848c';
    ctx.beginPath();
    ctx.moveTo(-21, 22);
    ctx.lineTo(-19, -14);
    ctx.quadraticCurveTo(-18, -30, 0, -30);
    ctx.quadraticCurveTo(18, -30, 19, -14);
    ctx.lineTo(21, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 石碑高光边与裂纹
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(-14, -20, 6, 36);

    ctx.strokeStyle = '#455a64';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, -24);
    ctx.lineTo(4, -14);
    ctx.lineTo(9, -8);
    ctx.stroke();

    // R.I.P. 刻字
    ctx.fillStyle = '#37474f';
    ctx.font = 'bold 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('R.I.P.', 0, -4);

    // 底部小土堆与青苔
    ctx.fillStyle = '#4e342e';
    ctx.beginPath();
    ctx.ellipse(0, 22, 23, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#558b2f';
    ctx.beginPath();
    ctx.ellipse(-12, 18, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(13, 19, 5, 2.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
    ctx.save();
    ctx.translate(p.x, p.y);

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 寒冰 / 孢子拖尾
    if (p.kind === 'snow') {
      ctx.fillStyle = 'rgba(129, 212, 250, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-10, 0, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spore') {
      ctx.fillStyle = 'rgba(206, 147, 216, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-8, 0, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle =
      p.kind === 'snow' ? '#4fc3f7' : p.kind === 'spore' ? '#ba68c8' : '#76ff03';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle =
      p.kind === 'snow' ? '#0277bd' : p.kind === 'spore' ? '#6a1b9a' : '#2e7d32';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 高光点
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawMower(ctx: CanvasRenderingContext2D, mower: LawnMower): void {
    ctx.save();
    ctx.translate(mower.x, mower.y + 8);

    if (mower.isAquatic) {
      // 泳池清洁车（蓝白流线艇身）
      ctx.fillStyle = '#0288d1';
      ctx.beginPath();
      ctx.roundRect(-20, -9, 36, 17, 7);
      ctx.fill();
      ctx.strokeStyle = '#01579b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#e1f5fe';
      ctx.beginPath();
      ctx.roundRect(-10, -14, 18, 9, 4);
      ctx.fill();

      ctx.fillStyle = '#ffca28';
      ctx.beginPath();
      ctx.arc(14, -1, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 把手
      ctx.strokeStyle = '#cfd8dc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(-28, -22);
      ctx.stroke();

      // 红色机身
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.roundRect(-20, -10, 36, 18, 6);
      ctx.fill();
      ctx.strokeStyle = '#8e0000';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 引擎盖
      ctx.fillStyle = '#455a64';
      ctx.fillRect(-8, -16, 16, 8);
    }

    // 轮子
    const wheelOffsets = [-12, 10];
    for (const wx of wheelOffsets) {
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.arc(wx, 10, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eceff1';
      ctx.beginPath();
      ctx.arc(wx, 10, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSun(ctx: CanvasRenderingContext2D, sun: SunOrb): void {
    // 即将消失时闪烁提示
    if (sun.state === 'resting' && sun.age > 8 && Math.floor(sun.age * 8) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(sun.x, sun.y);

    // 外圈柔光
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, sun.radius + 10);
    glow.addColorStop(0, 'rgba(255, 241, 118, 0.85)');
    glow.addColorStop(1, 'rgba(255, 213, 79, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, sun.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    // 旋转光芒
    ctx.save();
    ctx.rotate(sun.rotation);
    ctx.fillStyle = '#ffca28';
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10);
      ctx.beginPath();
      ctx.moveTo(-5, -14);
      ctx.lineTo(0, -sun.radius);
      ctx.lineTo(5, -14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 核心太阳圆
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f57f17';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  private drawBowlingNut(ctx: CanvasRenderingContext2D, nut: BowlingNut): void {
    ctx.save();
    ctx.translate(nut.x, nut.y);

    // 地面滚动阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 旋转球体
    ctx.rotate(nut.rotation);
    ctx.fillStyle = nut.explosive ? '#e53935' : '#c68b4e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = nut.explosive ? '#7f0000' : '#7c4d25';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 滚动高光与表情
    ctx.fillStyle = nut.explosive
      ? 'rgba(255, 235, 59, 0.4)'
      : 'rgba(255, 240, 210, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-7, -8, 6, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-6, -4, 4, 0, Math.PI * 2);
    ctx.arc(6, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-5, -4, 1.8, 0, Math.PI * 2);
    ctx.arc(7, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawDebris(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const d of engine.particles.debris) {
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rotation);

      if (d.kind === 'cone') {
        ctx.fillStyle = '#fb8c00';
        ctx.beginPath();
        ctx.moveTo(-11, 6);
        ctx.lineTo(0, -16);
        ctx.lineTo(11, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#bf360c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fff8e1';
        ctx.fillRect(-6, -6, 12, 3.5);
      } else if (d.kind === 'bucket') {
        ctx.fillStyle = '#90a4ae';
        ctx.beginPath();
        ctx.moveTo(-12, 8);
        ctx.lineTo(-10, -11);
        ctx.lineTo(10, -11);
        ctx.lineTo(12, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#37474f';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = 'rgba(198, 40, 40, 0.75)';
        ctx.fillRect(2, -10, 6, 8);
      } else if (d.kind === 'head') {
        const skin = d.chilled ? '#79c2e6' : '#94b07c';
        const dark = d.chilled ? '#4682a6' : '#617a4e';
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // 晕眩叉叉眼
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-7, -4);
        ctx.lineTo(-3, 0);
        ctx.moveTo(-3, -4);
        ctx.lineTo(-7, 0);
        ctx.moveTo(2, -4);
        ctx.lineTo(6, 0);
        ctx.moveTo(6, -4);
        ctx.lineTo(2, 0);
        ctx.stroke();
      } else if (d.kind === 'body') {
        // 无头西装/运动服向后倒地
        const coat = d.chilled ? '#557a99' : d.isVaulter ? '#8e24aa' : '#6d5241';
        const pants = d.chilled ? '#3d5870' : d.isVaulter ? '#512da8' : '#3d4f5c';
        ctx.fillStyle = pants;
        ctx.fillRect(-8, -14, 16, 14);
        ctx.fillStyle = coat;
        ctx.beginPath();
        ctx.roundRect(-11, -38, 22, 26, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const p of engine.particles.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const t of engine.particles.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = `bold ${t.fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
