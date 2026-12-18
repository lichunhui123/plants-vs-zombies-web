import type { PlantType } from '../config/plants';
import type { Plant } from '../entities/Plant';

export function drawPlantSprite(
  ctx: CanvasRenderingContext2D,
  type: PlantType,
  x: number,
  y: number,
  age: number,
  opts?: {
    hpRatio?: number;
    recoil?: number;
    hitFlash?: number;
    armed?: boolean;
    armProgress?: number;
    fuseRatio?: number;
    chewing?: boolean;
    chewProgress?: number;
    biteAnim?: number;
    grown?: boolean;
    bustProgress?: number;
    alpha?: number;
  },
): void {
  const hpRatio = opts?.hpRatio ?? 1;
  const recoil = opts?.recoil ?? 0;
  const hitFlash = opts?.hitFlash ?? 0;
  const alpha = opts?.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // 底部阴影
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(age * 3.2) * 0.05;
  const bob = Math.sin(age * 3.2) * 2;

  switch (type) {
    case 'sunflower':
      drawSunflower(ctx, age, sway, bob, recoil);
      break;
    case 'peashooter':
      drawShooter(ctx, sway, bob, recoil, '#53c64c', '#2e7d32', false, false);
      break;
    case 'snowpea':
      drawShooter(ctx, sway, bob, recoil, '#58c8f5', '#0277bd', true, false);
      break;
    case 'repeater':
      drawShooter(ctx, sway, bob, recoil, '#38a849', '#1b5e20', false, true);
      break;
    case 'wallnut':
    case 'bowlingnut':
      drawWallnut(ctx, bob, hpRatio);
      break;
    case 'explodenut':
      drawExplodeNut(ctx, bob);
      break;
    case 'tallnut':
      drawTallNut(ctx, bob, hpRatio);
      break;
    case 'potatomine':
      drawPotatoMine(ctx, age, opts?.armed ?? true, opts?.armProgress ?? 1);
      break;
    case 'cherrybomb':
      drawCherryBomb(ctx, age, opts?.fuseRatio ?? 0);
      break;
    case 'chomper':
      drawChomper(
        ctx,
        age,
        sway,
        bob,
        opts?.chewing ?? false,
        opts?.chewProgress ?? 0,
        opts?.biteAnim ?? 0,
      );
      break;
    case 'puffshroom':
      drawPuffShroom(ctx, bob, recoil);
      break;
    case 'sunshroom':
      drawSunShroom(ctx, age, bob, recoil, opts?.grown ?? false);
      break;
    case 'gravebuster':
      drawGraveBuster(ctx, age, opts?.bustProgress ?? 0);
      break;
    case 'lilypad':
      drawLilyPad(ctx, age);
      break;
    case 'tanglekelp':
      drawTangleKelp(ctx, age);
      break;
    case 'threepeater':
      drawThreepeater(ctx, age, sway, bob, recoil);
      break;
  }

  // 受击泛白提示
  if (hitFlash > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(-45, -45, 90, 90);
  }

  ctx.restore();
}

export function drawPlantEntity(ctx: CanvasRenderingContext2D, plant: Plant): void {
  const fuseTotal = plant.config.fuseTime ?? 0.9;
  const fuseRatio =
    plant.type === 'cherrybomb' ? Math.max(0, 1 - plant.actionTimer / fuseTotal) : 0;

  drawPlantSprite(ctx, plant.type, plant.x, plant.y, plant.age, {
    hpRatio: plant.hp / plant.maxHp,
    recoil: plant.recoil,
    hitFlash: plant.hitFlash,
    armed: plant.armed,
    armProgress: plant.armProgress,
    fuseRatio,
    chewing: plant.chewing,
    chewProgress: plant.chewProgress,
    biteAnim: plant.biteAnim,
    grown: plant.grown,
    bustProgress: plant.bustProgress,
  });

  // 受损植物显示紧凑血条（樱桃炸弹除外）
  if (plant.type !== 'cherrybomb' && plant.hp < plant.maxHp) {
    const w = 44;
    const h = 5;
    const bx = plant.x - w / 2;
    const by = plant.y + 34;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(bx, by, w, h);
    const ratio = Math.max(0, plant.hp / plant.maxHp);
    ctx.fillStyle = ratio > 0.5 ? '#66bb6a' : ratio > 0.25 ? '#ffa726' : '#ef5350';
    ctx.fillRect(bx, by, w * ratio, h);
  }
}

function drawStemAndLeaves(ctx: CanvasRenderingContext2D, color = '#2e7d32'): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(-4, 12, 0, -2);
  ctx.stroke();

  ctx.fillStyle = '#43a047';
  ctx.beginPath();
  ctx.ellipse(-13, 24, 12, 5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(13, 24, 12, 5, 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawSunflower(
  ctx: CanvasRenderingContext2D,
  age: number,
  sway: number,
  bob: number,
  recoil: number,
): void {
  drawStemAndLeaves(ctx);

  ctx.save();
  ctx.translate(0, -10 + bob);
  ctx.rotate(sway);
  const scale = 1 + recoil * 0.14;
  ctx.scale(scale, scale);

  // 温暖柔光
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 32);
  glow.addColorStop(0, 'rgba(255, 238, 88, 0.32)');
  glow.addColorStop(1, 'rgba(255, 238, 88, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();

  // 花瓣
  const petalCount = 12;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2 + age * 0.35;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 === 0 ? '#ffca28' : '#ffb300';
    ctx.beginPath();
    ctx.ellipse(0, -21, 6.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 花盘
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4e342e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 笑脸
  ctx.fillStyle = '#1f1410';
  ctx.beginPath();
  ctx.arc(-5, -3, 2.3, 0, Math.PI * 2);
  ctx.arc(5, -3, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-5.6, -3.7, 0.9, 0, Math.PI * 2);
  ctx.arc(4.4, -3.7, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1f1410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 1, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawShooter(
  ctx: CanvasRenderingContext2D,
  sway: number,
  bob: number,
  recoil: number,
  mainColor: string,
  darkColor: string,
  isSnow: boolean,
  isRepeater: boolean,
): void {
  drawStemAndLeaves(ctx, darkColor);

  ctx.save();
  ctx.translate(-recoil * 6, -12 + bob);
  ctx.rotate(sway - recoil * 0.08);

  if (isSnow) {
    ctx.fillStyle = '#b3e5fc';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-14, i * 6);
      ctx.lineTo(-27, i * 9 - 4);
      ctx.lineTo(-15, i * 6 + 6);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.ellipse(-18, -6, 8, 4.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    if (isRepeater) {
      ctx.beginPath();
      ctx.ellipse(-19, 3, 9, 4.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.roundRect(8, -8, 17, 15, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.ellipse(25, -0.5, 4.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(4, -5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(5, -6, 1.1, 0, Math.PI * 2);
  ctx.fill();

  if (isRepeater) {
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(9, -7);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWallnut(
  ctx: CanvasRenderingContext2D,
  bob: number,
  hpRatio: number,
): void {
  ctx.save();
  ctx.translate(0, 2 + bob * 0.4);

  ctx.fillStyle = '#c68b4e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c4d25';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
  ctx.beginPath();
  ctx.ellipse(-7, -10, 6, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();

  if (hpRatio < 0.66) {
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-5, -7);
    ctx.lineTo(-9, 1);
    ctx.stroke();
  }
  if (hpRatio < 0.33) {
    ctx.beginPath();
    ctx.moveTo(13, -12);
    ctx.lineTo(6, -2);
    ctx.lineTo(12, 9);
    ctx.stroke();
  }

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-7, -5, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7, -5, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(-6.5, -5, 2.2, 0, Math.PI * 2);
  ctx.arc(6.5, -5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4e2d11';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (hpRatio > 0.5) {
    ctx.arc(0, 7, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.arc(0, 14, 6, 1.15 * Math.PI, 1.85 * Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}

function drawPotatoMine(
  ctx: CanvasRenderingContext2D,
  age: number,
  armed: boolean,
  armProgress: number,
): void {
  ctx.save();
  ctx.translate(0, 12);

  ctx.fillStyle = '#795548';
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!armed) {
    ctx.fillStyle = '#b9895b';
    ctx.beginPath();
    ctx.arc(0, 10, 11, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-18, -8, 36, 5);
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(-18, -8, 36 * armProgress, 5);
  } else {
    ctx.fillStyle = '#c8925d';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#4e342e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, -22);
    ctx.stroke();

    const blink = Math.sin(age * 9) > 0;
    ctx.fillStyle = blink ? '#ff1744' : '#b71c1c';
    ctx.beginPath();
    ctx.arc(0, -24, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-6, 1, 2.3, 0, Math.PI * 2);
    ctx.arc(6, 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCherryBomb(
  ctx: CanvasRenderingContext2D,
  age: number,
  fuseRatio: number,
): void {
  ctx.save();
  const pulse = 1 + fuseRatio * 0.35 + Math.sin(age * 24) * 0.06;
  ctx.scale(pulse, pulse);

  ctx.strokeStyle = '#33691e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.quadraticCurveTo(-4, -24, 2, -26);
  ctx.quadraticCurveTo(10, -22, 13, 4);
  ctx.stroke();

  const cherries = [
    { cx: -13, cy: 10 },
    { cx: 13, cy: 12 },
  ];
  for (const c of cherries) {
    ctx.fillStyle = fuseRatio > 0.7 ? '#ff5252' : '#d32f2f';
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f0000';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(c.cx - 4, c.cy - 2, 2.6, 0, Math.PI * 2);
    ctx.arc(c.cx + 4, c.cy - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(c.cx - 4, c.cy - 2, 1.2, 0, Math.PI * 2);
    ctx.arc(c.cx + 4, c.cy - 2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3e0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.cx - 8, c.cy - 7);
    ctx.lineTo(c.cx - 1, c.cy - 4);
    ctx.moveTo(c.cx + 8, c.cy - 7);
    ctx.lineTo(c.cx + 1, c.cy - 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawChomper(
  ctx: CanvasRenderingContext2D,
  age: number,
  sway: number,
  bob: number,
  chewing: boolean,
  chewProgress: number,
  biteAnim: number,
): void {
  drawStemAndLeaves(ctx, '#1b5e20');

  // 绿色尖刺花萼
  ctx.fillStyle = '#388e3c';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4, 4);
    ctx.lineTo(i * 9 - 2, -6);
    ctx.lineTo(i * 4 + 5, 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  const lungeX = biteAnim > 0 ? Math.sin((biteAnim / 0.45) * Math.PI) * 16 : 0;
  const chewSquash = chewing ? 1 + Math.sin(age * 11) * 0.1 : 1;
  ctx.translate(lungeX, -12 + bob);
  ctx.rotate(sway);
  ctx.scale(chewSquash, 2 - chewSquash);

  // 头部主体（紫色大嘴花）
  ctx.fillStyle = '#8e24aa';
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a148c';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // 后脑紫红棘刺
  ctx.fillStyle = '#ba68c8';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-15, i * 8);
    ctx.lineTo(-27, i * 11);
    ctx.lineTo(-14, i * 8 + 6);
    ctx.closePath();
    ctx.fill();
  }

  if (chewing) {
    // 鼓腮咀嚼状态
    ctx.fillStyle = '#ab47bc';
    ctx.beginPath();
    ctx.ellipse(8, 3, 14, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a148c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 紧闭锯齿嘴缝
    ctx.strokeStyle = '#f3e5f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.lineTo(8, 1);
    ctx.lineTo(13, 5);
    ctx.lineTo(19, 2);
    ctx.stroke();
  } else {
    // 张开血盆大口等待猎物
    const jawOpen = 0.25 + Math.sin(age * 4) * 0.08 + (biteAnim > 0 ? 0.22 : 0);
    ctx.fillStyle = '#880e4f';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 19, -jawOpen * Math.PI, jawOpen * Math.PI);
    ctx.closePath();
    ctx.fill();

    // 锋利白牙
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) {
      const tx = 6 + i * 5;
      ctx.beginPath();
      ctx.moveTo(tx - 2, -9 + i);
      ctx.lineTo(tx, -3);
      ctx.lineTo(tx + 2, -9 + i);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(tx - 2, 9 - i);
      ctx.lineTo(tx, 3);
      ctx.lineTo(tx + 2, 9 - i);
      ctx.fill();
    }
  }

  // 淡紫斑点
  ctx.fillStyle = 'rgba(225, 190, 231, 0.5)';
  ctx.beginPath();
  ctx.arc(-6, -8, 3, 0, Math.PI * 2);
  ctx.arc(-10, 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 消化进度条
  if (chewing) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(-18, -38, 36, 5);
    ctx.fillStyle = '#ce93d8';
    ctx.fillRect(-18, -38, 36 * chewProgress, 5);
  }
}

function drawPuffShroom(
  ctx: CanvasRenderingContext2D,
  bob: number,
  recoil: number,
): void {
  ctx.save();
  ctx.translate(-recoil * 4, 10 + bob * 0.5);

  // 蘑菇柄
  ctx.fillStyle = '#ede7f6';
  ctx.beginPath();
  ctx.roundRect(-10, -2, 20, 20, 7);
  ctx.fill();
  ctx.strokeStyle = '#7e57c2';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 紫色蘑菇伞盖
  ctx.fillStyle = '#9c27b0';
  ctx.beginPath();
  ctx.ellipse(0, -6, 18, 12, 0, Math.PI, 0);
  ctx.quadraticCurveTo(18, 2, 0, 2);
  ctx.quadraticCurveTo(-18, 2, -18, -6);
  ctx.fill();
  ctx.strokeStyle = '#4a148c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 伞盖斑点
  ctx.fillStyle = '#ce93d8';
  ctx.beginPath();
  ctx.arc(-7, -10, 3, 0, Math.PI * 2);
  ctx.arc(5, -12, 2.5, 0, Math.PI * 2);
  ctx.arc(10, -6, 2, 0, Math.PI * 2);
  ctx.fill();

  // 小喷嘴
  ctx.fillStyle = '#ba68c8';
  ctx.beginPath();
  ctx.roundRect(7, 4, 10, 7, 3);
  ctx.fill();
  ctx.strokeStyle = '#4a148c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 眼睛
  ctx.fillStyle = '#1f1024';
  ctx.beginPath();
  ctx.arc(-2, 6, 2, 0, Math.PI * 2);
  ctx.arc(4, 6, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSunShroom(
  ctx: CanvasRenderingContext2D,
  age: number,
  bob: number,
  recoil: number,
  grown: boolean,
): void {
  ctx.save();
  const baseScale = grown ? 1.18 : 0.82;
  const scale = baseScale * (1 + recoil * 0.14);
  ctx.translate(0, (grown ? 2 : 10) + bob * 0.6);
  ctx.scale(scale, scale);

  // 发光光晕
  const glowRadius = grown ? 30 : 22;
  const glow = ctx.createRadialGradient(0, -4, 4, 0, -4, glowRadius);
  glow.addColorStop(0, grown ? 'rgba(255, 241, 118, 0.48)' : 'rgba(255, 224, 130, 0.34)');
  glow.addColorStop(1, 'rgba(255, 213, 79, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -4, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // 蘑菇柄
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.roundRect(-10, -2, 20, 22, 8);
  ctx.fill();
  ctx.strokeStyle = '#f57f17';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 金色伞盖
  const pulse = Math.sin(age * 4) * 0.8;
  ctx.fillStyle = grown ? '#ffca28' : '#ffd54f';
  ctx.beginPath();
  ctx.ellipse(0, -7, 19 + pulse * 0.3, 13, 0, Math.PI, 0);
  ctx.quadraticCurveTo(19, 2, 0, 2);
  ctx.quadraticCurveTo(-19, 2, -19, -7);
  ctx.fill();
  ctx.strokeStyle = '#e65100';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 亮黄斑点
  ctx.fillStyle = '#fff9c4';
  ctx.beginPath();
  ctx.arc(-8, -11, 3.2, 0, Math.PI * 2);
  ctx.arc(6, -12, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛与微笑
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(-4.5, 6, 2, 0, Math.PI * 2);
  ctx.arc(4.5, 6, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3e2723';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 9, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawGraveBuster(
  ctx: CanvasRenderingContext2D,
  age: number,
  bustProgress: number,
): void {
  ctx.save();
  const shakeX = Math.sin(age * 28) * 1.8;
  const sinkY = bustProgress * 12;
  ctx.translate(shakeX, sinkY);

  // 深褐树皮藤蔓主体（包裹墓碑）
  ctx.fillStyle = '#4e423b';
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.quadraticCurveTo(-28, -4, -18, -22);
  ctx.quadraticCurveTo(-6, -32, 0, -24);
  ctx.quadraticCurveTo(8, -32, 18, -22);
  ctx.quadraticCurveTo(28, -4, 24, 24);
  ctx.lineTo(14, 18);
  ctx.lineTo(6, 26);
  ctx.lineTo(-4, 18);
  ctx.lineTo(-14, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2b221e';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // 苔藓纹理
  ctx.fillStyle = '#558b2f';
  ctx.beginPath();
  ctx.ellipse(-11, -15, 6, 3.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(12, -10, 5, 3, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // 发光琥珀凶狠眼睛
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.ellipse(-8, -5, 4.5, 3.2, 0.2, 0, Math.PI * 2);
  ctx.ellipse(8, -5, 4.5, 3.2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(-8, -5, 1.5, 0, Math.PI * 2);
  ctx.arc(8, -5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 啃咬大嘴
  const chomp = Math.abs(Math.sin(age * 12)) * 4;
  ctx.fillStyle = '#211815';
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 4 + chomp, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 清除进度条
  if (bustProgress > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-20, -38, 40, 5);
    ctx.fillStyle = '#ffb300';
    ctx.fillRect(-20, -38, 40 * bustProgress, 5);
  }
}

function drawLilyPad(ctx: CanvasRenderingContext2D, age: number): void {
  ctx.save();
  const floatY = Math.sin(age * 2.8) * 1.8;
  ctx.translate(0, 14 + floatY);

  // 水波光环
  const ripple = 1 + Math.sin(age * 3.2) * 0.06;
  ctx.strokeStyle = 'rgba(224, 247, 250, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 4, 30 * ripple, 12 * ripple, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 碧绿大荷叶（右侧经典 V 形缺口）
  ctx.fillStyle = '#2e9e68';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.ellipse(0, 0, 27, 13, 0, 0.28, Math.PI * 2 - 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b5e3a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 叶脉
  ctx.strokeStyle = 'rgba(165, 245, 200, 0.45)';
  ctx.lineWidth = 1.4;
  for (const ang of [-2.4, -1.5, -0.7, 0.8, 1.8, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * 20, Math.sin(ang) * 9);
    ctx.stroke();
  }

  // 可爱小眼睛
  ctx.fillStyle = '#1b3a28';
  ctx.beginPath();
  ctx.arc(-6, -2, 2, 0, Math.PI * 2);
  ctx.arc(3, -2, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawThreepeater(
  ctx: CanvasRenderingContext2D,
  age: number,
  sway: number,
  bob: number,
  recoil: number,
): void {
  // 三叉茎干
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  const heads = [
    { hx: -2, hy: -26 },
    { hx: 6, hy: -10 },
    { hx: -4, hy: 6 },
  ];
  for (const h of heads) {
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.quadraticCurveTo(-8, 10, h.hx, h.hy);
    ctx.stroke();
  }

  // 底部双叶
  ctx.fillStyle = '#43a047';
  ctx.beginPath();
  ctx.ellipse(-13, 25, 12, 5, -0.35, 0, Math.PI * 2);
  ctx.ellipse(13, 25, 12, 5, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // 三个豌豆头
  heads.forEach((h, idx) => {
    ctx.save();
    const headBob = Math.sin(age * 3.5 + idx * 1.4) * 1.6;
    ctx.translate(h.hx - recoil * 4, h.hy + bob * 0.4 + headBob);
    ctx.rotate(sway * 0.7);

    ctx.fillStyle = '#53c64c';
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 发射口
    ctx.fillStyle = '#53c64c';
    ctx.beginPath();
    ctx.roundRect(5, -5.5, 12, 10.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b5e20';
    ctx.beginPath();
    ctx.ellipse(17, -0.3, 3.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(3, -3.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(3.8, -4.2, 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });
}

function drawTallNut(
  ctx: CanvasRenderingContext2D,
  bob: number,
  hpRatio: number,
): void {
  ctx.save();
  ctx.translate(0, -6 + bob * 0.3);

  const grad = ctx.createLinearGradient(-20, -34, 20, 32);
  grad.addColorStop(0, '#c78a4a');
  grad.addColorStop(0.65, '#a66b32');
  grad.addColorStop(1, '#75461d');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-18, -32);
  ctx.bezierCurveTo(-24, -12, -25, 16, -18, 32);
  ctx.quadraticCurveTo(0, 38, 18, 32);
  ctx.bezierCurveTo(25, 16, 24, -12, 18, -32);
  ctx.quadraticCurveTo(0, -40, -18, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3414';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 242, 214, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-8, -20, 6, 11, -0.25, 0, Math.PI * 2);
  ctx.fill();

  if (hpRatio < 0.66) {
    ctx.strokeStyle = '#4a290f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(-5, -12);
    ctx.lineTo(-10, -2);
    ctx.stroke();
  }
  if (hpRatio < 0.35) {
    ctx.beginPath();
    ctx.moveTo(15, -16);
    ctx.lineTo(7, -4);
    ctx.lineTo(13, 10);
    ctx.stroke();
  }

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-7.5, -10, 4.8, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, -10, 4.8, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b1410';
  ctx.beginPath();
  ctx.arc(-6.8, -10, 2.3, 0, Math.PI * 2);
  ctx.arc(8.2, -10, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4a290f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-13, -17);
  ctx.lineTo(-2, -15);
  ctx.moveTo(13, -17);
  ctx.lineTo(2, -15);
  ctx.stroke();

  if (hpRatio < 0.35) {
    ctx.fillStyle = '#81d4fa';
    ctx.beginPath();
    ctx.ellipse(11, -3, 2.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#4a290f';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(6, 4);
  ctx.stroke();

  ctx.restore();
}

function drawTangleKelp(ctx: CanvasRenderingContext2D, age: number): void {
  ctx.save();
  ctx.translate(0, 8);

  const ripple = 1 + Math.sin(age * 3.4) * 0.08;
  ctx.strokeStyle = 'rgba(178, 235, 242, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 10, 26 * ripple, 10 * ripple, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#1b5e20';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(age * 4 + i * 1.1) * 5;
    ctx.beginPath();
    ctx.moveTo(i * 6, 12);
    ctx.quadraticCurveTo(i * 9 + sway, -4, i * 7 - sway * 0.6, -20 + Math.abs(i) * 4);
    ctx.stroke();
  }

  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d3b13';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.ellipse(-6, -2, 3.6, 2.4, 0.25, 0, Math.PI * 2);
  ctx.ellipse(6, -2, 3.6, 2.4, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(-5.5, -2, 1.3, 0, Math.PI * 2);
  ctx.arc(5.5, -2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawExplodeNut(ctx: CanvasRenderingContext2D, bob: number): void {
  ctx.save();
  ctx.translate(0, 2 + bob * 0.4);

  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7f0000';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 235, 59, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-7, -10, 6, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9c4';
  ctx.beginPath();
  ctx.ellipse(-7, -5, 4.5, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(7, -5, 4.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(-6.5, -5, 2.2, 0, Math.PI * 2);
  ctx.arc(6.5, -5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4a0000';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(-2, -9);
  ctx.moveTo(12, -12);
  ctx.lineTo(2, -9);
  ctx.stroke();

  ctx.restore();
}
