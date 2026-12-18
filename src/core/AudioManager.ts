import type { LevelTheme } from '../config/levels';

// 白天草坪：轻快俏皮的 Grasswalk 风格律动（D小调/F大调交替弹拨）
const DAY_LEAD = [
  587.33, 0, 698.46, 659.25, 587.33, 0, 523.25, 587.33,
  659.25, 0, 698.46, 880.0, 783.99, 0, 659.25, 0,
  698.46, 0, 659.25, 587.33, 523.25, 0, 440.0, 523.25,
  587.33, 659.25, 587.33, 0, 440.0, 0, 0, 0,
];
const DAY_BASS = [
  146.83, 0, 220.0, 0, 146.83, 0, 220.0, 0,
  130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
  174.61, 0, 130.81, 0, 110.0, 0, 164.81, 0,
  146.83, 0, 110.0, 0, 146.83, 0, 0, 0,
];

// 黑夜草坪：神秘爵士 Moongrains 风格律动（E小调颤音琴+低音行进）
const NIGHT_LEAD = [
  329.63, 0, 392.0, 0, 493.88, 0, 466.16, 440.0,
  392.0, 0, 329.63, 0, 293.66, 0, 329.63, 0,
  392.0, 0, 493.88, 0, 587.33, 0, 523.25, 493.88,
  440.0, 0, 392.0, 329.63, 311.13, 0, 329.63, 0,
];
const NIGHT_BASS = [
  164.81, 0, 196.0, 0, 164.81, 0, 146.83, 0,
  130.81, 0, 164.81, 0, 123.47, 0, 146.83, 0,
  164.81, 0, 246.94, 0, 196.0, 0, 164.81, 0,
  130.81, 0, 123.47, 0, 110.0, 0, 123.47, 0,
];

// 泳池草坪：明快热带风情 Watery Graves 风格律动（G大调阳光马林巴）
const POOL_LEAD = [
  783.99, 0, 659.25, 783.99, 987.77, 0, 880.0, 783.99,
  659.25, 0, 587.33, 659.25, 783.99, 0, 0, 0,
  880.0, 0, 783.99, 880.0, 1046.5, 0, 987.77, 880.0,
  783.99, 659.25, 587.33, 659.25, 783.99, 0, 0, 0,
];
const POOL_BASS = [
  196.0, 0, 293.66, 0, 196.0, 0, 293.66, 0,
  164.81, 0, 246.94, 0, 196.0, 0, 246.94, 0,
  220.0, 0, 196.0, 0, 261.63, 0, 196.0, 0,
  146.83, 0, 220.0, 0, 196.0, 0, 0, 0,
];

export type AudioBus = 'sfx' | 'bgm';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private sfxVolume = 1;
  private bgmVolume = 0.7;
  private lastChompTime = 0;
  private chompAlt = false;

  private bgmTimer: number | null = null;
  private bgmTheme: LevelTheme = 'day';
  private bgmStep = 0;
  private bgmActive = false;

  /** 在用户首次点击/按键的同步事件栈中调用，彻底解除浏览器自动播放静音限制 */
  public unlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(1.85, this.ctx.currentTime);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
        this.bgmGain.connect(this.masterGain);

        this.masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext, bus: AudioBus = 'sfx'): AudioNode {
    if (bus === 'bgm') return this.bgmGain ?? this.masterGain ?? ctx.destination;
    return this.sfxGain ?? this.masterGain ?? ctx.destination;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  public setBgmVolume(volume: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.bgmGain) {
      this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 1.0);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgmTimerOnly();
    } else {
      this.unlock();
      if (this.bgmActive) {
        this.startBgmLoop();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public startBgm(theme: LevelTheme): void {
    this.bgmTheme = theme;
    this.bgmActive = true;
    this.bgmStep = 0;
    this.stopBgmTimerOnly();
    if (!this.muted) {
      this.unlock();
      this.startBgmLoop();
    }
  }

  public stopBgm(): void {
    this.bgmActive = false;
    this.stopBgmTimerOnly();
  }

  private stopBgmTimerOnly(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop(): void {
    if (typeof window === 'undefined') return;
    this.stopBgmTimerOnly();
    const stepMs = this.bgmTheme === 'night' ? 270 : this.bgmTheme === 'pool' ? 200 : 215;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmActive) return;
      const lead =
        this.bgmTheme === 'night'
          ? NIGHT_LEAD
          : this.bgmTheme === 'pool'
            ? POOL_LEAD
            : DAY_LEAD;
      const bass =
        this.bgmTheme === 'night'
          ? NIGHT_BASS
          : this.bgmTheme === 'pool'
            ? POOL_BASS
            : DAY_BASS;
      const idx = this.bgmStep % lead.length;
      const lFreq = lead[idx];
      const bFreq = bass[idx];

      if (lFreq > 0) {
        this.playTone(
          lFreq,
          lFreq * 0.997,
          this.bgmTheme === 'night' ? 0.25 : 0.16,
          this.bgmTheme === 'night' ? 'sine' : 'triangle',
          this.bgmTheme === 'night' ? 0.032 : 0.036,
          0,
          'bgm',
        );
      }
      if (bFreq > 0) {
        this.playTone(
          bFreq,
          bFreq * 0.99,
          0.2,
          'triangle',
          this.bgmTheme === 'night' ? 0.042 : 0.034,
          0,
          'bgm',
        );
      }
      // 轻柔节拍沙锤点缀
      if (idx % 4 === 2) {
        this.playFilteredNoise(0.035, 'highpass', 5200, 1, 0.014, undefined, 0, 'bgm');
      }
      this.bgmStep++;
    }, stepMs);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    bus: AudioBus = 'sfx',
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx, bus));

    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    q: number,
    volume: number,
    freqEnd?: number,
    delay = 0,
    bus: AudioBus = 'sfx',
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, start);
    filter.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.01, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx, bus));

    src.start(start);
    src.stop(start + duration + 0.01);
  }

  /** 经典松土+落叶种植声 */
  public playPlant(): void {
    this.playTone(155, 68, 0.11, 'sine', 0.2);
    this.playFilteredNoise(0.12, 'bandpass', 650, 1.4, 0.14, 240);
    this.playFilteredNoise(0.08, 'highpass', 1800, 1, 0.06, 900, 0.03);
  }

  /** 泳池落水清脆水花声 */
  public playSplash(): void {
    this.playTone(340, 160, 0.12, 'sine', 0.16);
    this.playFilteredNoise(0.18, 'bandpass', 1100, 1.2, 0.16, 420);
    this.playTone(580, 740, 0.09, 'sine', 0.08, 0.05);
  }

  /** 保龄球坚果撞击僵尸：清脆木球碰瓶声（连击音高递增） */
  public playBowlingStrike(combo = 1): void {
    const pitchBoost = Math.min(1.6, 1 + (combo - 1) * 0.14);
    this.playTone(190 * pitchBoost, 95 * pitchBoost, 0.12, 'triangle', 0.22);
    this.playTone(540 * pitchBoost, 320 * pitchBoost, 0.1, 'sine', 0.14, 0.015);
    this.playFilteredNoise(0.08, 'bandpass', 1600 * pitchBoost, 1.8, 0.12, 600);
  }

  /** 铁铲挖土金属声 */
  public playShovel(): void {
    this.playFilteredNoise(0.14, 'bandpass', 1400, 2.2, 0.12, 520);
    this.playTone(920, 610, 0.09, 'triangle', 0.07, 0.02);
  }

  /** 经典阳光收集：清脆晶莹竖琴叮咚 */
  public playSunCollect(): void {
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.005, 0.16, 'sine', 0.1 - i * 0.012, i * 0.042);
      this.playTone(n * 2, n * 2, 0.09, 'triangle', 0.03, i * 0.042);
    });
  }

  /** 经典豌豆发射：轻快气泡“噗！” / 寒冰清脆冰晶声 */
  public playShoot(isSnow = false): void {
    if (isSnow) {
      this.playTone(640, 280, 0.08, 'sine', 0.085);
      this.playTone(1760, 2240, 0.07, 'sine', 0.035, 0.01);
      this.playFilteredNoise(0.06, 'highpass', 3200, 1.5, 0.035);
    } else {
      this.playTone(460, 175, 0.075, 'sine', 0.09);
      this.playFilteredNoise(0.045, 'bandpass', 1200, 2, 0.04, 500);
    }
  }

  /** 经典材质区分命中：普通湿润噗嗤 / 路障空心塑料咚哒 / 铁桶清脆金属当啷 */
  public playHit(isMetal = false, isCone = false): void {
    if (isMetal) {
      // 经典铁桶“当啷！”非谐波金属泛音
      const partials = [640, 965, 1490, 2180];
      partials.forEach((f, idx) => {
        this.playTone(f, f * 0.96, 0.13 - idx * 0.02, 'triangle', 0.075 - idx * 0.012);
      });
      this.playFilteredNoise(0.04, 'highpass', 2600, 2, 0.05);
    } else if (isCone) {
      // 经典塑料路障空心“咚哒！”
      this.playTone(420, 240, 0.07, 'triangle', 0.11);
      this.playTone(760, 520, 0.05, 'sine', 0.06, 0.01);
    } else {
      // 经典豌豆命中“噗嗤”溅射
      this.playTone(230, 95, 0.065, 'sine', 0.095);
      this.playFilteredNoise(0.06, 'bandpass', 950, 1.8, 0.08, 360);
    }
  }

  /** 经典僵尸啃食：富有节奏的清脆“咔嚓咔嚓” */
  public playChomp(): void {
    const now = performance.now();
    if (now - this.lastChompTime < 360) return;
    this.lastChompTime = now;
    this.chompAlt = !this.chompAlt;

    const base = this.chompAlt ? 175 : 150;
    this.playTone(base, 65, 0.08, 'triangle', 0.1);
    this.playFilteredNoise(0.09, 'bandpass', this.chompAlt ? 1250 : 980, 2.0, 0.11, 420);
  }

  /** 僵尸低沉“额啊啊...”嘶吼 */
  public playZombieGroan(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.linearRampToValueAtTime(132, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.65);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(4.5, now);
    formant.frequency.setValueAtTime(520, now);
    formant.frequency.exponentialRampToValueAtTime(290, now + 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(now);
    osc.stop(now + 0.7);
  }

  /** 樱桃炸弹 / 土豆雷震撼“轰隆！” */
  public playExplosion(): void {
    this.playTone(115, 28, 0.45, 'sine', 0.28);
    this.playTone(80, 24, 0.36, 'triangle', 0.2);
    this.playFilteredNoise(0.5, 'lowpass', 900, 0.9, 0.28, 80);
    this.playFilteredNoise(0.22, 'bandpass', 2200, 1.2, 0.1, 450, 0.05);
  }

  /** 经典除草机发动引擎轰鸣 */
  public playMower(): void {
    this.playTone(75, 165, 0.42, 'sawtooth', 0.11);
    this.playTone(150, 240, 0.38, 'square', 0.04, 0.05);
    this.playFilteredNoise(0.45, 'bandpass', 380, 1.5, 0.12, 820);
  }

  /** 撑杆跳弹性起跳“嗖—蹦！” */
  public playVault(): void {
    this.playTone(190, 560, 0.2, 'sine', 0.11);
    this.playFilteredNoise(0.18, 'bandpass', 700, 2.2, 0.07, 1900);
  }

  /** 食人花大口吞噬“咔嚓—咕噜！” */
  public playDevour(): void {
    this.playTone(210, 62, 0.14, 'sawtooth', 0.14);
    this.playFilteredNoise(0.12, 'bandpass', 1100, 1.8, 0.14, 320);
    this.playTone(135, 78, 0.16, 'sine', 0.12, 0.11);
  }

  /** 墓碑吞噬者碎石崩裂声 */
  public playGraveCrumble(): void {
    this.playFilteredNoise(0.32, 'lowpass', 580, 1.1, 0.16, 110);
    this.playTone(125, 52, 0.24, 'triangle', 0.12);
    this.playFilteredNoise(0.12, 'bandpass', 1800, 2.5, 0.07, 620, 0.09);
  }

  /** 一大波僵尸来袭号角 + 尸潮低吼 */
  public playHugeWave(): void {
    this.playTone(196, 185, 0.45, 'sawtooth', 0.09);
    this.playTone(233.08, 220, 0.5, 'sawtooth', 0.075, 0.24);
    setTimeout(() => this.playZombieGroan(), 180);
  }

  /** 经典通关欢快凯旋旋律 */
  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const delays = [0, 0.11, 0.22, 0.34, 0.48, 0.58];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.005, idx === notes.length - 1 ? 0.42 : 0.16, 'triangle', 0.13, delays[idx]);
      this.playTone(n / 2, n / 2, 0.18, 'sine', 0.06, delays[idx]);
    });
  }

  /** 经典失败下行悲鸣 + 啃脑声 */
  public playGameOver(): void {
    const notes = [349.23, 329.63, 311.13, 293.66, 220.0];
    notes.forEach((n, idx) => {
      this.playTone(
        n,
        n * 0.94,
        idx === notes.length - 1 ? 0.55 : 0.22,
        'sawtooth',
        0.09,
        idx * 0.2,
      );
    });
    setTimeout(() => this.playZombieGroan(), 260);
  }
}
