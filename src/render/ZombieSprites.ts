import type { Zombie } from '../entities/Zombie';

export function drawZombieEntity(ctx: CanvasRenderingContext2D, z: Zombie): void {
  ctx.save();
  ctx.translate(z.x, z.y);

  // 1. 地面投影（水路改为水波，陆地绘制阴影）
  const shadowScale = Math.max(0.5, 1 - z.jumpHeight / 110);
  if (!z.inWater) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 35, 22 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 撑杆跳空中位移与翻越姿态
  if (z.jumpHeight > 0) {
    ctx.translate(0, -z.jumpHeight);
    ctx.rotate(-Math.sin(z.vaultProgress * Math.PI) * 0.52);
  }

  const isRunning = z.hasPole && !z.eating;
  const strideFreq = isRunning ? 1.7 : 1;
  const strideAmp = isRunning ? 11 : 7.5;
  const walkSwing = z.eating ? 0 : Math.sin(z.walkPhase * strideFreq) * strideAmp;
  const liftFront = z.eating ? 0 : Math.max(0, Math.cos(z.walkPhase * strideFreq)) * 3.5;
  const liftBack = z.eating ? 0 : Math.max(0, -Math.cos(z.walkPhase * strideFreq)) * 3.5;
  const bodyBob = z.inWater
    ? Math.sin(z.walkPhase * 1.4) * 3.2 - 5
    : z.eating
      ? Math.sin(z.eatPhase) * 2.5
      : Math.abs(Math.sin(z.walkPhase * strideFreq)) * (isRunning ? 4.5 : 2.8);
  const lean = z.eating
    ? -0.15 - Math.sin(z.eatPhase) * 0.09
    : isRunning
      ? -0.22
      : -0.07;

  // 配色方案（普通 / 撑杆跳运动员 / 寒冰减速）
  const chilled = z.isChilled;
  const skinLight = chilled ? '#a8e4ff' : '#b2cc9a';
  const skinMain = chilled ? '#79c2e6' : '#94b07c';
  const skinDark = chilled ? '#4682a6' : '#617a4e';

  const isVaulter = z.type === 'polevaulter';
  const coatMain = chilled ? '#557a99' : isVaulter ? '#8e24aa' : '#6d5241';
  const coatDark = chilled ? '#3b5873' : isVaulter ? '#5c1275' : '#4a3529';
  const pantsMain = chilled ? '#3d5870' : isVaulter ? '#512da8' : '#3d4f5c';
  const pantsDark = chilled ? '#2a3e52' : isVaulter ? '#311b92' : '#263238';
  const shoeColor = chilled ? '#263847' : isVaulter ? '#eceff1' : '#3e2723';

  // 2. 立体双腿与鞋子（水路中下半身浸在泳池水下，不绘制陆地双腿）
  if (!z.inWater) {
    drawLeg(ctx, 5, 11, -walkSwing, liftBack, pantsDark, shoeColor, isVaulter);
    drawLeg(ctx, -4, 11, walkSwing, liftFront, pantsMain, shoeColor, isVaulter);
  }

  // 身体上半身容器
  ctx.save();
  ctx.translate(0, -bodyBob);
  ctx.rotate(lean);

  // 3. 后手臂（举旗 / 伸出）
  if (z.type === 'flag') {
    drawFlagAndArm(ctx, z.walkPhase, coatDark, skinMain, skinDark);
  } else {
    const backArmRot = z.eating
      ? -0.18 + Math.sin(z.eatPhase + 0.8) * 0.25
      : -0.12 - Math.sin(z.walkPhase * strideFreq) * 0.14;
    drawArm(ctx, -2, -9, backArmRot, coatDark, skinDark, skinDark, isVaulter, false);
  }

  // 4. 破损西装躯干 / 运动员上衣
  drawTorso(ctx, coatMain, coatDark, chilled, isVaulter);

  // 5. 经典卡通僵尸头部
  drawHead(ctx, z, skinLight, skinMain, skinDark, chilled, isVaulter);

  // 6. 护甲（路障 / 铁桶）
  if (z.armorHp > 0) {
    const armorRatio = z.armorHp / Math.max(1, z.maxArmorHp);
    if (z.type === 'conehead') {
      drawTrafficCone(ctx, armorRatio);
    } else if (z.type === 'buckethead') {
      drawMetalBucket(ctx, armorRatio);
    }
  }

  // 7. 前手臂（含撑杆）
  const frontArmRot = z.eating
    ? 0.08 + Math.sin(z.eatPhase) * 0.3
    : 0.06 + Math.sin(z.walkPhase * strideFreq) * 0.14;
  drawArm(ctx, 2, -6, frontArmRot, coatMain, skinMain, skinDark, isVaulter, z.hasPole);

  // 7.5 泳池黄色小鸭救生圈与水面波纹
  if (z.inWater) {
    drawDuckyFloatie(ctx, z.walkPhase, chilled);
  }

  // 8. 寒冰减速霜晶特效
  if (chilled) {
    drawFrostCrystals(ctx, z.walkPhase);
  }

  // 9. 受击闪白
  if (z.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-2, -16, 19, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 10. 受伤血条（护甲蓝色 / 本体红色）
  if (z.totalHp < z.maxTotalHp) {
    const w = 40;
    const h = 4.5;
    const bx = -w / 2;
    const by = -62;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, w + 2, h + 2, 2);
    ctx.fill();

    const ratio = Math.max(0, z.totalHp / z.maxTotalHp);
    ctx.fillStyle = z.armorHp > 0 ? '#42a5f5' : ratio > 0.4 ? '#ff7043' : '#ef5350';
    ctx.beginPath();
    ctx.roundRect(bx, by, w * ratio, h, 1.5);
    ctx.fill();
  }

  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  swingX: number,
  liftY: number,
  pantsColor: string,
  shoeColor: string,
  isVaulter: boolean,
): void {
  const footX = hipX + swingX;
  const footY = 31 - liftY;
  const kneeX = (hipX + footX) / 2 - 2.5;
  const kneeY = (hipY + footY) / 2;

  ctx.strokeStyle = pantsColor;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();

  // 裤脚卷边
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(footX - 4, footY - 3);
  ctx.lineTo(footX + 4, footY - 3);
  ctx.stroke();

  // 立体卡通鞋
  ctx.fillStyle = shoeColor;
  ctx.beginPath();
  ctx.ellipse(footX - 3, footY + 2, 8, 4.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1412';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (isVaulter) {
    // 运动鞋红条纹
    ctx.fillStyle = '#e53935';
    ctx.fillRect(footX - 6, footY + 0.5, 6, 2);
  }
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  coatMain: string,
  coatDark: string,
  chilled: boolean,
  isVaulter: boolean,
): void {
  // 西装/运动服主轮廓（略微驼背梯形）
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.moveTo(-12, -14);
  ctx.lineTo(11, -13);
  ctx.lineTo(13, 13);
  // 下摆锯齿破损边
  ctx.lineTo(7, 15);
  ctx.lineTo(3, 12);
  ctx.lineTo(-3, 15);
  ctx.lineTo(-9, 12);
  ctx.lineTo(-13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (isVaulter) {
    // 运动服白色竖条与领口
    ctx.fillStyle = '#f3e5f5';
    ctx.fillRect(-10, -13, 4, 24);
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(-6, -13);
    ctx.lineTo(4, -13);
    ctx.lineTo(-1, -6);
    ctx.closePath();
    ctx.fill();
  } else {
    // 白色旧衬衫内领
    ctx.fillStyle = chilled ? '#cfe8f7' : '#e6dfd3';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(3, -14);
    ctx.lineTo(-3, -2);
    ctx.closePath();
    ctx.fill();

    // 经典歪斜红领带
    ctx.fillStyle = chilled ? '#8c3b5e' : '#c62828';
    ctx.beginPath();
    ctx.moveTo(-4.5, -12);
    ctx.lineTo(-0.5, -12);
    ctx.lineTo(1, 5);
    ctx.lineTo(-2.5, 9);
    ctx.lineTo(-5.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6e1111';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 西装翻领与纽扣
    ctx.strokeStyle = coatDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -13);
    ctx.lineTo(-5, -3);
    ctx.moveTo(4, -13);
    ctx.lineTo(1, -3);
    ctx.stroke();

    ctx.fillStyle = '#2d1e17';
    ctx.beginPath();
    ctx.arc(5, 3, 1.8, 0, Math.PI * 2);
    ctx.arc(5, 9, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  angle: number,
  sleeveColor: string,
  skinColor: string,
  skinDark: string,
  isVaulter: boolean,
  withPole: boolean,
): void {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(angle);

  // 袖子
  ctx.strokeStyle = sleeveColor;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-10, 4);
  ctx.lineTo(-19, 2);
  ctx.stroke();

  // 运动员护腕
  if (isVaulter) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, 2.5);
    ctx.lineTo(-19, 2);
    ctx.stroke();
  }

  // 僵尸手掌与弯曲三指
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-22, 2, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-28, 3);
  ctx.moveTo(-25, 3);
  ctx.lineTo(-28, 6);
  ctx.stroke();

  // 撑杆跳长杆（红白条纹撑杆）
  if (withPole) {
    ctx.save();
    ctx.strokeStyle = '#eceff1';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(24, -14);
    ctx.lineTo(-46, 15);
    ctx.stroke();

    // 红色装饰条纹与防滑握把
    ctx.strokeStyle = '#e53935';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.lineTo(-24, 6);
    ctx.moveTo(-36, 11);
    ctx.lineTo(-46, 15);
    ctx.stroke();

    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.arc(-46, 15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawFlagAndArm(
  ctx: CanvasRenderingContext2D,
  walkPhase: number,
  coatDark: string,
  skinColor: string,
  skinDark: string,
): void {
  ctx.save();
  // 举起旗帜的后手臂
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.lineTo(-14, -18);
  ctx.stroke();

  ctx.fillStyle = skinColor;
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-15, -19, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 木旗杆
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-15, -14);
  ctx.lineTo(-15, -56);
  ctx.stroke();

  // 旗杆顶球
  ctx.fillStyle = '#ffca28';
  ctx.beginPath();
  ctx.arc(-15, -57, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 飘动破损红旗
  const wave = Math.sin(walkPhase * 1.5) * 3.5;
  ctx.fillStyle = '#c62828';
  ctx.beginPath();
  ctx.moveTo(-14, -55);
  ctx.quadraticCurveTo(2, -57 + wave, 18, -51 + wave);
  ctx.lineTo(13, -44 + wave * 0.6);
  ctx.lineTo(17, -37 + wave);
  ctx.quadraticCurveTo(2, -35 + wave * 0.5, -14, -36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7f0000';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 旗帜上的粉色大脑徽章
  ctx.fillStyle = '#f48fb1';
  ctx.beginPath();
  ctx.ellipse(0, -45 + wave * 0.5, 6.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ad1457';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, -45 + wave * 0.5);
  ctx.quadraticCurveTo(0, -48 + wave * 0.5, 4, -45 + wave * 0.5);
  ctx.stroke();

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  skinLight: string,
  skinMain: string,
  skinDark: string,
  chilled: boolean,
  isVaulter: boolean,
): void {
  ctx.save();
  // 低血量时轻微晃头
  const lowHp = z.bodyHp < z.maxBodyHp * 0.5;
  const headWobble = lowHp ? Math.sin(z.walkPhase * 2) * 0.08 : 0;
  ctx.translate(-3, -27);
  ctx.rotate(headWobble);

  // 脖子
  ctx.fillStyle = skinDark;
  ctx.fillRect(-2, 10, 9, 8);

  // 右侧小耳朵
  ctx.fillStyle = skinMain;
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(13, 1, 3.8, 5.2, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 经典略带梨形/饱满额头的僵尸脑袋
  const headGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 20);
  headGrad.addColorStop(0, skinLight);
  headGrad.addColorStop(0.7, skinMain);
  headGrad.addColorStop(1, skinDark);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.bezierCurveTo(-17, -18, 15, -20, 15, -3);
  ctx.bezierCurveTo(15, 10, 10, 16, 1, 16);
  ctx.bezierCurveTo(-9, 16, -13, 11, -14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 凌乱几撮头发（未戴帽子时显露）
  if (z.armorHp <= 0) {
    ctx.strokeStyle = '#3b332d';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(-6, -23, -11, -20);
    ctx.moveTo(3, -16);
    ctx.quadraticCurveTo(5, -23, 10, -21);
    ctx.moveTo(7, -14);
    ctx.quadraticCurveTo(13, -18, 15, -14);
    ctx.stroke();
  }

  // 撑杆跳红白发带与飘带
  if (isVaulter) {
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.roundRect(-15, -12, 30, 5.5, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-15, -10, 30, 1.8);

    // 脑后飘动红带子
    const ribbonWave = Math.sin(z.walkPhase * 2) * 3;
    ctx.strokeStyle = '#e53935';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -9);
    ctx.quadraticCurveTo(22, -10 + ribbonWave, 27, -6 + ribbonWave);
    ctx.stroke();
  }

  // 黑眼圈
  ctx.fillStyle = chilled ? 'rgba(30, 70, 110, 0.3)' : 'rgba(65, 55, 45, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-7, -1, 6.2, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(3, -1, 5.2, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 经典一大一小呆萌圆眼
  ctx.fillStyle = '#fff9c4';
  ctx.strokeStyle = '#332924';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-7, -2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(3, -2, 4.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 瞳孔（略微斗鸡/呆滞感）
  ctx.fillStyle = '#1a1412';
  ctx.beginPath();
  ctx.arc(-8.2, -2, 1.8, 0, Math.PI * 2);
  ctx.arc(2.2, -2.4, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // 耷拉的眼皮/眉毛
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -7);
  ctx.lineTo(-2, -6);
  ctx.moveTo(0, -6);
  ctx.lineTo(8, -8);
  ctx.stroke();

  // 鼻子小孔
  ctx.fillStyle = skinDark;
  ctx.beginPath();
  ctx.arc(-4, 3.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // 嘴巴与参差不齐的僵尸牙齿（啃食时大口开合）
  const mouthH = z.eating ? 4.5 + Math.abs(Math.sin(z.eatPhase)) * 4.5 : 3.2;
  ctx.fillStyle = '#4a181c';
  ctx.beginPath();
  ctx.ellipse(-4, 9.5, 7.5, mouthH, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d0f12';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // 上排参差白牙
  ctx.fillStyle = '#f5f0dc';
  ctx.fillRect(-9, 6.8, 3, 3.2);
  ctx.fillRect(-4, 6.8, 2.8, 2.6);
  ctx.fillRect(0, 6.8, 2.6, 3.4);

  // 低血量额头创可贴
  if (lowHp && z.armorHp <= 0) {
    ctx.save();
    ctx.translate(4, -11);
    ctx.rotate(0.35);
    ctx.fillStyle = '#f5d5a7';
    ctx.fillRect(-5, -2.2, 10, 4.4);
    ctx.strokeStyle = '#a1887f';
    ctx.lineWidth = 1;
    ctx.strokeRect(-5, -2.2, 10, 4.4);
    ctx.restore();
  }

  ctx.restore();
}

function drawTrafficCone(ctx: CanvasRenderingContext2D, armorRatio: number): void {
  ctx.save();
  ctx.translate(-3, -41);
  ctx.rotate(armorRatio < 0.5 ? 0.18 : 0.04);

  // 路障底座宽边
  ctx.fillStyle = '#ef6c00';
  ctx.beginPath();
  ctx.ellipse(0, 5, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bf360c';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 立体锥体渐变
  const coneGrad = ctx.createLinearGradient(-12, 0, 12, 0);
  coneGrad.addColorStop(0, '#ffa726');
  coneGrad.addColorStop(0.55, '#fb8c00');
  coneGrad.addColorStop(1, '#d84315');

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(-13, 4);
  ctx.lineTo(-2.5, -22);
  ctx.lineTo(2.5, -22);
  ctx.lineTo(13, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#bf360c';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 白色反光环带
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.moveTo(-8.5, -6);
  ctx.lineTo(8.5, -6);
  ctx.lineTo(6.8, -11);
  ctx.lineTo(-6.8, -11);
  ctx.closePath();
  ctx.fill();

  // 破损凹痕裂纹
  if (armorRatio < 0.55) {
    ctx.strokeStyle = '#6d1b00';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -15);
    ctx.lineTo(2, -10);
    ctx.lineTo(-2, -4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMetalBucket(ctx: CanvasRenderingContext2D, armorRatio: number): void {
  ctx.save();
  ctx.translate(-3, -40);
  ctx.rotate(armorRatio < 0.5 ? 0.14 : -0.05);

  // 金属渐变桶身
  const metalGrad = ctx.createLinearGradient(-15, 0, 15, 0);
  metalGrad.addColorStop(0, '#cfd8dc');
  metalGrad.addColorStop(0.3, '#eceff1');
  metalGrad.addColorStop(0.65, '#90a4ae');
  metalGrad.addColorStop(1, '#546e7a');

  ctx.fillStyle = metalGrad;
  ctx.beginPath();
  ctx.moveTo(-15, 7);
  ctx.lineTo(-12, -16);
  ctx.lineTo(13, -16);
  ctx.lineTo(15, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 桶口加强卷边
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath();
  ctx.roundRect(-16, 4, 32, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // 经典红色油漆渍
  ctx.fillStyle = 'rgba(198, 40, 40, 0.78)';
  ctx.beginPath();
  ctx.moveTo(4, -15);
  ctx.lineTo(11, -15);
  ctx.lineTo(10, -4);
  ctx.quadraticCurveTo(8, -1, 6, -5);
  ctx.closePath();
  ctx.fill();

  // 金属铁丝提手
  ctx.strokeStyle = '#455a64';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 3, 14, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // 破损凹坑
  if (armorRatio < 0.5) {
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -10);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-8, -2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawDuckyFloatie(
  ctx: CanvasRenderingContext2D,
  phase: number,
  chilled: boolean,
): void {
  ctx.save();
  ctx.translate(0, 12);

  // 水面泛白波纹
  const r = 1 + Math.sin(phase * 2.2) * 0.08;
  ctx.fillStyle = 'rgba(178, 235, 242, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 28 * r, 8 * r, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 8, 25 * r, 6.5 * r, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 黄色救生圈环身
  ctx.fillStyle = chilled ? '#b2ebf2' : '#fdd835';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = chilled ? '#00838f' : '#f57f17';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 救生圈高光条
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 2, 16, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  // 前端可爱小鸭头
  ctx.fillStyle = chilled ? '#e0f7fa' : '#ffeb3b';
  ctx.beginPath();
  ctx.arc(-19, -5, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = chilled ? '#00838f' : '#f57f17';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 橙色鸭嘴
  ctx.fillStyle = '#fb8c00';
  ctx.beginPath();
  ctx.ellipse(-26, -4, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 小鸭黑眼睛
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(-21, -7, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFrostCrystals(ctx: CanvasRenderingContext2D, phase: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(179, 229, 252, 0.85)';
  const offsets = [
    { x: -16, y: -32 },
    { x: 14, y: -18 },
    { x: -12, y: 8 },
  ];
  offsets.forEach((o, i) => {
    const bob = Math.sin(phase * 2 + i * 2) * 2.5;
    ctx.save();
    ctx.translate(o.x, o.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  });
  ctx.restore();
}
