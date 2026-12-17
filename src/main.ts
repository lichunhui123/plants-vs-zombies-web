import './style.css';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config/constants';
import { PLANT_CONFIGS } from './config/plants';
import { GameEngine } from './core/GameEngine';
import { Renderer } from './render/Renderer';
import { HUD } from './ui/HUD';
import { Modals } from './ui/Modals';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new Renderer(canvas);

let hud: HUD;
let modals: Modals;

const engine = new GameEngine({
  onStateChange: (state, stats) => {
    hud?.setVisible(state !== 'MENU' && state !== 'SEED_SELECT');
    modals?.syncState(state, stats);
  },
  onWaveBanner: (text, isFinal) => {
    hud?.showBanner(text, isFinal);
  },
  onHudSync: () => {
    hud?.sync();
  },
});

hud = new HUD(engine);
modals = new Modals(
  engine,
  (levelId) => {
    const enteredSelect = engine.prepareLevel(levelId);
    if (!enteredSelect) {
      hud.rebuildForLevel();
    }
  },
  (levelId, deck) => {
    engine.startLevel(levelId, deck);
    hud.rebuildForLevel();
  },
);

// 坐标映射：兼容响应式缩放与触控 Pointer 事件
function getCanvasCoords(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

let activeTouchPointerId: number | null = null;
let touchMoved = false;
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = getCanvasCoords(e.clientX, e.clientY);
  engine.handlePointerMove(x, y);

  if (e.pointerType === 'touch') {
    activeTouchPointerId = e.pointerId;
    touchMoved = false;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);

    // 触控按下时优先即时收集阳光，提升移动端手感
    if (engine.state === 'PLAYING') {
      const collected = engine.sunManager.tryCollectAt(x, y);
      if (collected > 0) {
        engine.audio.playSunCollect();
        engine.particles.spawnText(x, y - 10, `+${collected}`, '#ffe066', 18);
        activeTouchPointerId = null;
      }
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = getCanvasCoords(e.clientX, e.clientY);
  engine.handlePointerMove(x, y);

  if (e.pointerType === 'touch' && activeTouchPointerId === e.pointerId) {
    const dist = Math.hypot(e.clientX - touchStartX, e.clientY - touchStartY);
    if (dist > 10) {
      touchMoved = true;
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch' && activeTouchPointerId === e.pointerId) {
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    engine.handlePointerMove(x, y);

    // 拖拽预览松手种植：若松手在有效格子上则执行种植/铲除，拖出草坪则安全取消防误触
    if (touchMoved) {
      const cell = engine.grid.pixelToCell(x, y);
      if (cell) {
        engine.handleCanvasClick(x, y);
      } else {
        engine.clearSelection();
      }
    } else {
      engine.handleCanvasClick(x, y);
    }
    activeTouchPointerId = null;
    engine.hoverCell = null;
  }
});

canvas.addEventListener('pointercancel', () => {
  activeTouchPointerId = null;
  engine.hoverCell = null;
});

canvas.addEventListener('mouseleave', () => {
  engine.hoverCell = null;
});

// 桌面端鼠标点击保持原生响应
canvas.addEventListener('click', (e) => {
  if ((e as PointerEvent).pointerType === 'touch') return;
  const { x, y } = getCanvasCoords(e.clientX, e.clientY);
  engine.handleCanvasClick(x, y);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  engine.clearSelection();
});

// 移动端竖屏横屏提示交互
const rotateOverlay = document.getElementById('rotate-overlay');
const dismissRotateBtn = document.getElementById('dismiss-rotate-btn');
const rotateFullscreenBtn = document.getElementById('rotate-fullscreen-btn');

dismissRotateBtn?.addEventListener('click', () => {
  rotateOverlay?.classList.add('dismissed');
});

rotateFullscreenBtn?.addEventListener('click', () => {
  const shell = document.getElementById('game-shell') ?? document.documentElement;
  void shell.requestFullscreen?.().catch(() => {});
  rotateOverlay?.classList.add('dismissed');
});

// 任何首次交互同步解锁 Web Audio，防止浏览器自动播放策略锁定静音
const unlockAudio = (): void => {
  engine.audio.unlock();
};
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

// 键盘快捷键：1-7 选卡、S 铲子、Escape 取消、Space 暂停
window.addEventListener('keydown', (e) => {
  if (engine.state !== 'PLAYING' && engine.state !== 'PAUSED') return;

  if (e.code === 'Space') {
    e.preventDefault();
    engine.togglePause();
    return;
  }

  if (engine.state !== 'PLAYING') return;

  if (e.key === 'Escape') {
    engine.clearSelection();
    return;
  }

  if (e.key.toLowerCase() === 's') {
    engine.toggleShovel();
    return;
  }

  for (const type of engine.activeDeck) {
    if (PLANT_CONFIGS[type].shortcut.toUpperCase() === e.key.toUpperCase()) {
      engine.selectPlant(type);
      break;
    }
  }
});

// 主循环
let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  engine.update(dt);
  renderer.render(engine, dt);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
