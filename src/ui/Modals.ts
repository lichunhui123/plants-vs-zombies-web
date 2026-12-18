import { MAX_DECK_SIZE, type GameState } from '../config/constants';
import {
  BOWLING_LEVEL_ID,
  ENDLESS_LEVEL_ID,
  LEVELS,
  NIGHT_START_LEVEL_ID,
  POOL_START_LEVEL_ID,
} from '../config/levels';
import { PLANT_CONFIGS, PLANT_ORDER, type PlantType } from '../config/plants';
import { ZOMBIE_CONFIGS, ZOMBIE_ORDER, type ZombieType } from '../config/zombies';
import type { GameEngine, GameStats } from '../core/GameEngine';
import { Zombie } from '../entities/Zombie';
import { drawPlantSprite } from '../render/PlantSprites';
import { drawZombieEntity } from '../render/ZombieSprites';

export class Modals {
  private menuOverlay = document.getElementById('menu-overlay')!;
  private pauseOverlay = document.getElementById('pause-overlay')!;
  private resultOverlay = document.getElementById('result-overlay')!;
  private almanacOverlay = document.getElementById('almanac-overlay')!;
  private seedSelectOverlay = document.getElementById('seed-select-overlay')!;
  private leaderboardOverlay = document.getElementById('leaderboard-overlay')!;

  private levelSelectorEl = document.getElementById('level-selector')!;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private nightBtn = document.getElementById('night-btn') as HTMLButtonElement;
  private poolBtn = document.getElementById('pool-btn') as HTMLButtonElement;
  private bowlingBtn = document.getElementById('bowling-btn') as HTMLButtonElement;
  private endlessBtn = document.getElementById('endless-btn') as HTMLButtonElement;
  private endlessRecordEl = document.getElementById('endless-record')!;
  private almanacBtn = document.getElementById('almanac-btn') as HTMLButtonElement;
  private leaderboardBtn = document.getElementById('leaderboard-btn') as HTMLButtonElement;
  private closeLeaderboardBtn = document.getElementById('close-leaderboard-btn') as HTMLButtonElement;
  private leaderboardListEl = document.getElementById('leaderboard-list')!;
  private closeAlmanacBtn = document.getElementById('close-almanac-btn') as HTMLButtonElement;

  private seedSelectTitleEl = document.getElementById('seed-select-title')!;
  private seedSelectCountEl = document.getElementById('seed-select-count')!;
  private selectedDeckBarEl = document.getElementById('selected-deck-bar')!;
  private seedPoolGridEl = document.getElementById('seed-pool-grid')!;
  private confirmDeckBtn = document.getElementById('confirm-deck-btn') as HTMLButtonElement;
  private recommendDeckBtn = document.getElementById('recommend-deck-btn') as HTMLButtonElement;
  private cancelDeckBtn = document.getElementById('cancel-deck-btn') as HTMLButtonElement;
  private tabPlantsBtn = document.getElementById('tab-plants') as HTMLButtonElement;
  private tabZombiesBtn = document.getElementById('tab-zombies') as HTMLButtonElement;
  private almanacListEl = document.getElementById('almanac-list')!;

  private resumeBtn = document.getElementById('resume-btn') as HTMLButtonElement;
  private restartPauseBtn = document.getElementById('restart-from-pause-btn') as HTMLButtonElement;
  private menuPauseBtn = document.getElementById('menu-from-pause-btn') as HTMLButtonElement;
  private sfxSlider = document.getElementById('sfx-volume-slider') as HTMLInputElement;
  private bgmSlider = document.getElementById('bgm-volume-slider') as HTMLInputElement;
  private sfxValEl = document.getElementById('sfx-volume-val')!;
  private bgmValEl = document.getElementById('bgm-volume-val')!;

  private resultIconEl = document.getElementById('result-icon')!;
  private resultTitleEl = document.getElementById('result-title')!;
  private resultDescEl = document.getElementById('result-desc')!;
  private resultStatsEl = document.getElementById('result-stats')!;
  private nextLevelBtn = document.getElementById('next-level-btn') as HTMLButtonElement;
  private retryBtn = document.getElementById('retry-btn') as HTMLButtonElement;
  private menuResultBtn = document.getElementById('menu-from-result-btn') as HTMLButtonElement;

  private selectedLevelId = 1;
  private almanacTab: 'plants' | 'zombies' = 'plants';
  private draftDeck: PlantType[] = [];

  constructor(
    private engine: GameEngine,
    private onPrepareLevel: (levelId: number) => void,
    private onStartWithDeck: (levelId: number, deck: PlantType[]) => void,
  ) {
    this.selectedLevelId = this.engine.saveData.unlockedLevel;
    this.bindEvents();
    this.renderLevelSelector();
    this.renderAlmanac();
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.onPrepareLevel(this.selectedLevelId);
    });

    this.nightBtn.addEventListener('click', () => {
      this.selectedLevelId = NIGHT_START_LEVEL_ID;
      this.onPrepareLevel(NIGHT_START_LEVEL_ID);
    });

    this.poolBtn.addEventListener('click', () => {
      this.selectedLevelId = POOL_START_LEVEL_ID;
      this.onPrepareLevel(POOL_START_LEVEL_ID);
    });

    this.bowlingBtn.addEventListener('click', () => {
      this.onPrepareLevel(BOWLING_LEVEL_ID);
    });

    this.endlessBtn.addEventListener('click', () => {
      this.onPrepareLevel(ENDLESS_LEVEL_ID);
    });

    this.leaderboardBtn.addEventListener('click', () => {
      this.leaderboardOverlay.classList.remove('hidden');
      this.renderLeaderboard();
    });

    this.closeLeaderboardBtn.addEventListener('click', () => {
      this.leaderboardOverlay.classList.add('hidden');
    });

    this.confirmDeckBtn.addEventListener('click', () => {
      if (this.draftDeck.length === 0) return;
      this.onStartWithDeck(this.engine.currentLevel.id, [...this.draftDeck]);
    });

    this.recommendDeckBtn.addEventListener('click', () => {
      const level = this.engine.currentLevel;
      const preferred: PlantType[] =
        level.theme === 'night'
          ? ['sunshroom', 'puffshroom', 'gravebuster', 'wallnut', 'potatomine', 'snowpea', 'repeater', 'cherrybomb']
          : level.theme === 'pool'
            ? ['sunflower', 'lilypad', 'tanglekelp', 'peashooter', 'tallnut', 'snowpea', 'threepeater', 'cherrybomb']
            : ['sunflower', 'peashooter', 'wallnut', 'tallnut', 'potatomine', 'snowpea', 'repeater', 'cherrybomb'];
      this.draftDeck = preferred
        .filter((t) => level.unlockedPlants.includes(t))
        .slice(0, MAX_DECK_SIZE);
      this.renderSeedSelector();
    });

    this.cancelDeckBtn.addEventListener('click', () => {
      this.engine.setState('MENU');
    });

    this.almanacBtn.addEventListener('click', () => {
      this.almanacOverlay.classList.remove('hidden');
      this.renderAlmanac();
    });

    this.closeAlmanacBtn.addEventListener('click', () => {
      this.almanacOverlay.classList.add('hidden');
    });

    this.tabPlantsBtn.addEventListener('click', () => {
      this.almanacTab = 'plants';
      this.tabPlantsBtn.classList.add('active');
      this.tabZombiesBtn.classList.remove('active');
      this.renderAlmanac();
    });

    this.tabZombiesBtn.addEventListener('click', () => {
      this.almanacTab = 'zombies';
      this.tabZombiesBtn.classList.add('active');
      this.tabPlantsBtn.classList.remove('active');
      this.renderAlmanac();
    });

    this.resumeBtn.addEventListener('click', () => {
      this.engine.togglePause();
    });

    const syncSliders = (): void => {
      const sfx = Number(this.sfxSlider.value) / 100;
      const bgm = Number(this.bgmSlider.value) / 100;
      this.sfxValEl.textContent = `${this.sfxSlider.value}%`;
      this.bgmValEl.textContent = `${this.bgmSlider.value}%`;
      this.engine.setAudioVolumes(sfx, bgm);
    };

    this.sfxSlider.addEventListener('input', syncSliders);
    this.bgmSlider.addEventListener('input', syncSliders);
    this.sfxSlider.addEventListener('change', () => {
      if (Number(this.sfxSlider.value) > 0) {
        this.engine.audio.playSunCollect();
      }
    });

    this.restartPauseBtn.addEventListener('click', () => {
      this.onPrepareLevel(this.engine.currentLevel.id);
    });

    this.menuPauseBtn.addEventListener('click', () => {
      this.engine.setState('MENU');
    });

    this.nextLevelBtn.addEventListener('click', () => {
      const nextId = Math.min(LEVELS.length, this.engine.currentLevel.id + 1);
      this.selectedLevelId = nextId;
      this.onPrepareLevel(nextId);
    });

    this.retryBtn.addEventListener('click', () => {
      this.onPrepareLevel(this.engine.currentLevel.id);
    });

    this.menuResultBtn.addEventListener('click', () => {
      this.engine.setState('MENU');
    });
  }

  public syncState(state: GameState, stats: GameStats): void {
    this.menuOverlay.classList.toggle('hidden', state !== 'MENU');
    this.seedSelectOverlay.classList.toggle('hidden', state !== 'SEED_SELECT');
    this.pauseOverlay.classList.toggle('hidden', state !== 'PAUSED');
    this.resultOverlay.classList.toggle(
      'hidden',
      state !== 'VICTORY' && state !== 'GAME_OVER',
    );

    if (state === 'MENU') {
      this.renderLevelSelector();
    } else if (state === 'PAUSED') {
      const sfxPct = Math.round(this.engine.audio.getSfxVolume() * 100);
      const bgmPct = Math.round(this.engine.audio.getBgmVolume() * 100);
      this.sfxSlider.value = String(sfxPct);
      this.bgmSlider.value = String(bgmPct);
      this.sfxValEl.textContent = `${sfxPct}%`;
      this.bgmValEl.textContent = `${bgmPct}%`;
    } else if (state === 'SEED_SELECT') {
      this.draftDeck = [...this.engine.activeDeck];
      this.seedSelectTitleEl.textContent = `${this.engine.currentLevel.name} · 选择出战阵容`;
      this.renderSeedSelector();
    } else if (state === 'VICTORY' || state === 'GAME_OVER') {
      const isWin = state === 'VICTORY';
      this.resultIconEl.textContent = isWin ? '🏆' : stats.isEndless ? '🔥' : '🧠';
      this.resultTitleEl.textContent = isWin
        ? '关卡胜利！'
        : stats.isEndless
          ? `无尽生存止步第 ${stats.endlessWave} 波`
          : '僵尸吃掉了你的脑子！';
      this.resultDescEl.textContent = isWin
        ? `成功守卫了后院（${stats.levelName}）！`
        : stats.isEndless
          ? `历史最佳：第 ${this.engine.saveData.endlessBestWave} 波 · 最高击杀 ${this.engine.saveData.endlessBestKills}`
          : `防线被突破了，调整植物阵容再来一次吧。`;

      this.resultStatsEl.innerHTML = `
        <div class="stat-item"><span>消灭僵尸</span><strong>${stats.zombiesDefeated}</strong></div>
        <div class="stat-item"><span>种植植物</span><strong>${stats.plantsPlanted}</strong></div>
        <div class="stat-item"><span>收集阳光</span><strong>${stats.sunCollected}</strong></div>
        <div class="stat-item"><span>${stats.isEndless ? '抵御波数' : '战斗用时'}</span><strong>${stats.isEndless ? `${stats.endlessWave} 波` : `${stats.elapsedSeconds}s`}</strong></div>
      `;

      const hasNext = isWin && !stats.isEndless && stats.levelId < LEVELS.length;
      this.nextLevelBtn.classList.toggle('hidden', !hasNext);
    }
  }

  public renderLevelSelector(): void {
    this.levelSelectorEl.innerHTML = '';
    const { unlockedLevel, completedLevels } = this.engine.saveData;

    for (const level of LEVELS) {
      const isNight = level.theme === 'night';
      const isPool = level.theme === 'pool';
      // 黑夜第 1 关与泳池第 1 关默认直接开放体验，其余按进度解锁
      const unlocked =
        level.id <= unlockedLevel ||
        level.id === NIGHT_START_LEVEL_ID ||
        level.id === POOL_START_LEVEL_ID;
      const completed = completedLevels.includes(level.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-pill';
      if (isNight) btn.classList.add('night-pill');
      if (isPool) btn.classList.add('pool-pill');
      if (this.selectedLevelId === level.id) btn.classList.add('selected');
      if (!unlocked) btn.classList.add('locked');
      if (completed) btn.classList.add('completed');

      const icon = isNight ? '🌙 ' : isPool ? '🏊 ' : '';
      btn.innerHTML = `
        <span class="level-num">${icon}${level.name}</span>
        <span class="level-sub">${unlocked ? level.subtitle : '未解锁'}</span>
        ${completed ? '<span class="level-check">✓</span>' : ''}
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          this.selectedLevelId = level.id;
          this.renderLevelSelector();
        });
      }

      this.levelSelectorEl.appendChild(btn);
    }

    const { endlessBestWave, endlessBestKills } = this.engine.saveData;
    this.endlessRecordEl.textContent =
      endlessBestWave > 0
        ? `🔥 无尽生存纪录：最高抵御 ${endlessBestWave} 波 · 最佳击杀 ${endlessBestKills} 只僵尸`
        : '🔥 无尽生存模式已开放：全 8 种植物自由布阵，挑战极限波次！';
  }

  private renderAlmanac(): void {
    this.almanacListEl.innerHTML = '';

    if (this.almanacTab === 'plants') {
      for (const type of PLANT_ORDER) {
        const cfg = PLANT_CONFIGS[type];
        const card = document.createElement('div');
        card.className = 'almanac-item almanac-with-portrait';
        const portrait = this.createMiniPlantCanvas(type);
        portrait.className = 'almanac-portrait';
        const body = document.createElement('div');
        body.className = 'almanac-body';
        body.innerHTML = `
          <div class="almanac-item-top">
            <strong>${cfg.name}</strong>
            <span class="almanac-tag">☀️ ${cfg.cost}</span>
            <span class="almanac-tag">⏱️ ${cfg.cooldown}s</span>
          </div>
          <p>${cfg.description}</p>
        `;
        card.append(portrait, body);
        this.almanacListEl.appendChild(card);
      }
    } else {
      for (const type of ZOMBIE_ORDER) {
        const cfg = ZOMBIE_CONFIGS[type];
        const card = document.createElement('div');
        card.className = 'almanac-item almanac-with-portrait';
        const portrait = this.createMiniZombieCanvas(type);
        portrait.className = 'almanac-portrait';
        const body = document.createElement('div');
        body.className = 'almanac-body';
        const totalHp = cfg.bodyHp + cfg.armorHp;
        body.innerHTML = `
          <div class="almanac-item-top">
            <strong>${cfg.name}</strong>
            <span class="almanac-tag">❤️ ${totalHp}</span>
            <span class="almanac-tag">👟 移速 ${cfg.speed}</span>
          </div>
          <p>${cfg.description}</p>
        `;
        card.append(portrait, body);
        this.almanacListEl.appendChild(card);
      }
    }
  }

  private renderSeedSelector(): void {
    const level = this.engine.currentLevel;
    this.seedSelectCountEl.textContent = `${this.draftDeck.length} / ${MAX_DECK_SIZE}`;
    this.confirmDeckBtn.disabled = this.draftDeck.length === 0;

    // 渲染已选卡槽
    this.selectedDeckBarEl.innerHTML = '';
    for (let i = 0; i < MAX_DECK_SIZE; i++) {
      const type = this.draftDeck[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = type ? 'deck-slot filled' : 'deck-slot empty';
      if (type) {
        const cfg = PLANT_CONFIGS[type];
        const mini = this.createMiniPlantCanvas(type);
        const label = document.createElement('span');
        label.textContent = cfg.name;
        slot.append(mini, label);
        slot.title = `点击移除 ${cfg.name}`;
        slot.addEventListener('click', () => {
          this.draftDeck = this.draftDeck.filter((t) => t !== type);
          this.renderSeedSelector();
        });
      } else {
        slot.textContent = '+';
      }
      this.selectedDeckBarEl.appendChild(slot);
    }

    // 渲染可选植物池
    this.seedPoolGridEl.innerHTML = '';
    for (const type of level.unlockedPlants) {
      const cfg = PLANT_CONFIGS[type];
      const isSelected = this.draftDeck.includes(type);
      const isFull = this.draftDeck.length >= MAX_DECK_SIZE;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pool-card';
      if (isSelected) card.classList.add('picked');
      if (!isSelected && isFull) card.classList.add('disabled');

      const mini = this.createMiniPlantCanvas(type);
      const nameEl = document.createElement('strong');
      nameEl.textContent = cfg.name;
      const costEl = document.createElement('span');
      costEl.textContent = `☀️ ${cfg.cost}`;

      card.append(mini, nameEl, costEl);
      card.title = `${cfg.name} (${cfg.cost} 阳光) - ${cfg.summary}`;
      card.addEventListener('click', () => {
        if (isSelected) {
          this.draftDeck = this.draftDeck.filter((t) => t !== type);
        } else if (this.draftDeck.length < MAX_DECK_SIZE) {
          this.draftDeck.push(type);
        }
        this.renderSeedSelector();
      });

      this.seedPoolGridEl.appendChild(card);
    }
  }

  private createMiniPlantCanvas(type: PlantType): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 40;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.scale(0.54, 0.54);
      drawPlantSprite(ctx, type, 44, 42, 0.3, { armed: true, armProgress: 1 });
      ctx.restore();
    }
    return c;
  }

  private createMiniZombieCanvas(type: ZombieType): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 72;
    const ctx = c.getContext('2d');
    if (ctx) {
      const mock = new Zombie(0, type, 0, 52, 74);
      mock.walkPhase = 0.6;
      ctx.save();
      ctx.scale(0.64, 0.64);
      drawZombieEntity(ctx, mock);
      ctx.restore();
    }
    return c;
  }

  private renderLeaderboard(): void {
    const entries = this.engine.saveData.leaderboard;
    this.leaderboardListEl.innerHTML = '';

    if (entries.length === 0) {
      this.leaderboardListEl.innerHTML =
        '<div class="empty-board">暂无战绩记录，通关任意关卡或挑战无尽生存即可上榜！</div>';
      return;
    }

    entries.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'leader-row';
      const dateStr = new Date(item.timestamp).toLocaleDateString('zh-CN');
      row.innerHTML = `
        <span class="leader-rank">#${idx + 1}</span>
        <div class="leader-main">
          <strong>${item.isEndless ? '🔥 ' : '🏆 '}${item.levelName}</strong>
          <span>${dateStr} · 用时 ${item.elapsedSeconds}s</span>
        </div>
        <div class="leader-metrics">
          <span>🌊 ${item.wave} 波</span>
          <span>🧟 ${item.zombiesDefeated} 击杀</span>
          <span>☀️ ${item.sunCollected}</span>
        </div>
      `;
      this.leaderboardListEl.appendChild(row);
    });
  }
}
