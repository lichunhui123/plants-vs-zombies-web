import { PLANT_CONFIGS, type PlantType } from '../config/plants';
import type { GameEngine } from '../core/GameEngine';
import { drawPlantSprite } from '../render/PlantSprites';

interface CardElements {
  button: HTMLButtonElement;
  cooldownOverlay: HTMLDivElement;
}

export class HUD {
  private hudEl = document.getElementById('hud')!;
  private bottomBarEl = document.getElementById('bottom-bar')!;
  private sunCountEl = document.getElementById('sun-count')!;
  private cardsContainer = document.getElementById('plant-cards')!;
  private shovelBtn = document.getElementById('shovel-btn') as HTMLButtonElement;
  private autoSunBtn = document.getElementById('auto-sun-btn') as HTMLButtonElement;
  private speedBtn = document.getElementById('speed-btn') as HTMLButtonElement;
  private muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
  private fullscreenBtn = document.getElementById('fullscreen-btn') as HTMLButtonElement;
  private pauseBtn = document.getElementById('pause-btn') as HTMLButtonElement;
  private levelBadgeEl = document.getElementById('level-badge')!;
  private waveFillEl = document.getElementById('wave-progress-fill')!;
  private waveFlagsEl = document.getElementById('wave-flags')!;
  private waveHeadEl = document.getElementById('wave-head')!;
  private waveBannerEl = document.getElementById('wave-banner')!;

  private cardMap = new Map<PlantType, CardElements>();
  private bannerTimer: number | null = null;

  constructor(private engine: GameEngine) {
    this.shovelBtn.addEventListener('click', () => {
      this.engine.toggleShovel();
    });

    this.autoSunBtn.addEventListener('click', () => {
      this.engine.toggleAutoCollectSun();
    });

    this.speedBtn.addEventListener('click', () => {
      const speed = this.engine.toggleSpeed();
      this.speedBtn.textContent = `${speed}x`;
      this.speedBtn.classList.toggle('active', speed === 2);
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.engine.audio.toggleMute();
      this.muteBtn.textContent = muted ? '🔇' : '🔊';
      this.muteBtn.classList.toggle('active', muted);
      if (!muted) {
        this.engine.audio.playSunCollect();
      }
    });

    this.fullscreenBtn.addEventListener('click', () => {
      const shell = document.getElementById('game-shell') ?? document.documentElement;
      if (!document.fullscreenElement) {
        void shell.requestFullscreen?.().catch(() => {});
      } else {
        void document.exitFullscreen?.().catch(() => {});
      }
    });

    document.addEventListener('fullscreenchange', () => {
      const active = Boolean(document.fullscreenElement);
      this.fullscreenBtn.classList.toggle('active', active);
    });

    this.pauseBtn.addEventListener('click', () => {
      this.engine.togglePause();
    });
  }

  public setVisible(visible: boolean): void {
    this.hudEl.classList.toggle('hidden', !visible);
    this.bottomBarEl.classList.toggle('hidden', !visible);
    if (!visible) {
      document.body.classList.remove('night-mode', 'pool-mode');
    }
  }

  public rebuildForLevel(): void {
    this.cardsContainer.innerHTML = '';
    this.cardMap.clear();

    const level = this.engine.currentLevel;
    const isNight = level.theme === 'night';
    const isPool = level.theme === 'pool';
    document.body.classList.toggle('night-mode', isNight);
    document.body.classList.toggle('pool-mode', isPool);
    const prefix = isNight ? '🌙 ' : isPool ? '🏊 ' : '';
    this.levelBadgeEl.textContent = `${prefix}${level.name} · ${level.subtitle}`;

    // 构建当前出战阵容植物卡牌
    for (const type of this.engine.activeDeck) {
      const cfg = PLANT_CONFIGS[type];
      const btn = document.createElement('button');
      btn.className = 'plant-card';
      btn.type = 'button';
      btn.title = `${cfg.name} (${cfg.cost} 阳光) - ${cfg.summary} [快捷键 ${cfg.shortcut}]`;

      const shortcutSpan = document.createElement('span');
      shortcutSpan.className = 'card-shortcut';
      shortcutSpan.textContent = cfg.shortcut;

      const previewCanvas = document.createElement('canvas');
      previewCanvas.width = 56;
      previewCanvas.height = 46;
      previewCanvas.className = 'card-canvas';
      const pctx = previewCanvas.getContext('2d');
      if (pctx) {
        pctx.save();
        pctx.scale(0.62, 0.62);
        drawPlantSprite(pctx, type, 45, 42, 0.4, { armed: true, armProgress: 1 });
        pctx.restore();
      }

      const nameSpan = document.createElement('span');
      nameSpan.className = 'card-name';
      nameSpan.textContent = cfg.name;

      const costSpan = document.createElement('span');
      costSpan.className = 'card-cost';
      costSpan.textContent = String(cfg.cost);

      const cdOverlay = document.createElement('div');
      cdOverlay.className = 'card-cooldown';

      btn.append(shortcutSpan, previewCanvas, nameSpan, costSpan, cdOverlay);
      btn.addEventListener('click', () => {
        this.engine.selectPlant(type);
      });

      this.cardsContainer.appendChild(btn);
      this.cardMap.set(type, { button: btn, cooldownOverlay: cdOverlay });
    }

    // 渲染波次旗帜标记
    this.waveFlagsEl.innerHTML = '';
    for (const ratio of this.engine.waveManager.getHugeWaveRatios()) {
      const flag = document.createElement('span');
      flag.className = 'wave-flag';
      flag.textContent = '🚩';
      flag.style.left = `${Math.round(ratio * 100)}%`;
      this.waveFlagsEl.appendChild(flag);
    }

    this.sync();
  }

  public sync(): void {
    this.sunCountEl.textContent = String(this.engine.sunManager.amount);
    this.shovelBtn.classList.toggle('active', this.engine.shovelActive);
    this.autoSunBtn.classList.toggle('active', this.engine.autoCollectSun);
    this.autoSunBtn.title = this.engine.autoCollectSun
      ? '自动收集阳光：已开启（点击关闭）'
      : '自动收集阳光：已关闭（点击开启）';
    this.speedBtn.textContent = `${this.engine.speedMultiplier}x`;
    this.speedBtn.classList.toggle('active', this.engine.speedMultiplier === 2);

    for (const [type, els] of this.cardMap.entries()) {
      const cfg = PLANT_CONFIGS[type];
      const canAfford = this.engine.sunManager.canAfford(cfg.cost);
      const cdRatio = this.engine.getCooldownRatio(type);
      const isSelected = this.engine.selectedPlant === type;

      els.button.classList.toggle('selected', isSelected);
      els.button.classList.toggle('disabled', !canAfford || cdRatio > 0);
      els.cooldownOverlay.style.height = `${Math.round(cdRatio * 100)}%`;
    }

    if (this.engine.currentLevel.endless) {
      const wave = Math.max(1, this.engine.waveManager.endlessWave);
      this.levelBadgeEl.textContent = `🔥 无尽生存 · 第 ${wave} 波`;
    }

    const progressPct = Math.round(this.engine.waveManager.getProgress() * 100);
    this.waveFillEl.style.width = `${progressPct}%`;
    this.waveHeadEl.style.left = `${progressPct}%`;
  }

  public showBanner(text: string, isFinal: boolean): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.waveBannerEl.textContent = text;
    this.waveBannerEl.classList.remove('hidden', 'final');
    if (isFinal) {
      this.waveBannerEl.classList.add('final');
    }
    this.bannerTimer = window.setTimeout(() => {
      this.waveBannerEl.classList.add('hidden');
      this.bannerTimer = null;
    }, 3200);
  }
}
