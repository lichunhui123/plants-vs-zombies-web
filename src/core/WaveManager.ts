import { GRID_ROWS } from '../config/constants';
import type { LevelConfig, WaveSpawn } from '../config/levels';
import type { ZombieType } from '../config/zombies';

export interface SpawnEvent {
  type: ZombieType;
  row: number;
}

export class WaveManager {
  private level!: LevelConfig;
  private elapsed = 0;
  private nextSpawnIndex = 0;
  private triggeredHugeWaves = new Set<number>();
  private sortedSpawns: WaveSpawn[] = [];
  private maxSpawnTime = 1;

  // 无尽模式状态
  public endlessWave = 0;
  private endlessNextWaveTime = 6;
  private endlessWaveDuration = 28;
  private endlessQueue: WaveSpawn[] = [];

  public loadLevel(level: LevelConfig): void {
    this.level = level;
    this.elapsed = 0;
    this.nextSpawnIndex = 0;
    this.triggeredHugeWaves.clear();

    if (level.endless) {
      this.endlessWave = 0;
      this.endlessNextWaveTime = 5;
      this.endlessWaveDuration = 26;
      this.endlessQueue = [];
      this.sortedSpawns = [];
      this.maxSpawnTime = 1;
    } else {
      this.sortedSpawns = [...level.spawns].sort((a, b) => a.time - b.time);
      this.maxSpawnTime =
        this.sortedSpawns.length > 0
          ? this.sortedSpawns[this.sortedSpawns.length - 1].time
          : 1;
    }
  }

  public isEndless(): boolean {
    return Boolean(this.level?.endless);
  }

  public update(
    dt: number,
    onSpawn: (event: SpawnEvent) => void,
    onHugeWave: (isFinal: boolean, customText?: string) => void,
  ): void {
    this.elapsed += dt;

    if (this.level.endless) {
      this.updateEndless(onSpawn, onHugeWave);
      return;
    }

    for (let i = 0; i < this.level.hugeWaveTimes.length; i++) {
      const waveTime = this.level.hugeWaveTimes[i];
      if (!this.triggeredHugeWaves.has(i) && this.elapsed >= waveTime) {
        this.triggeredHugeWaves.add(i);
        const isFinal = i === this.level.hugeWaveTimes.length - 1;
        onHugeWave(isFinal);
      }
    }

    while (
      this.nextSpawnIndex < this.sortedSpawns.length &&
      this.elapsed >= this.sortedSpawns[this.nextSpawnIndex].time
    ) {
      const entry = this.sortedSpawns[this.nextSpawnIndex++];
      const row = this.resolveRow(entry.type, entry.row);
      onSpawn({ type: entry.type, row });
    }
  }

  private resolveRow(type: ZombieType, explicitRow?: number): number {
    const totalRows = this.level.rows ?? GRID_ROWS;
    if (explicitRow !== undefined && explicitRow >= 0 && explicitRow < totalRows) {
      return explicitRow;
    }
    const waterRows = this.level.waterRows ?? [];
    if (type === 'ducky' && waterRows.length > 0) {
      return waterRows[Math.floor(Math.random() * waterRows.length)];
    }
    if (type === 'polevaulter' && waterRows.length > 0) {
      const landRows = Array.from({ length: totalRows }, (_, i) => i).filter(
        (r) => !waterRows.includes(r),
      );
      if (landRows.length > 0) {
        return landRows[Math.floor(Math.random() * landRows.length)];
      }
    }
    return Math.floor(Math.random() * totalRows);
  }

  private updateEndless(
    onSpawn: (event: SpawnEvent) => void,
    onHugeWave: (isFinal: boolean, customText?: string) => void,
  ): void {
    if (this.elapsed >= this.endlessNextWaveTime) {
      this.endlessWave++;
      const waveNum = this.endlessWave;
      const baseTime = this.elapsed;
      const count = Math.min(28, 4 + Math.floor(waveNum * 2.1));
      const spread = Math.max(12, 22 - waveNum * 0.4);

      const batch: WaveSpawn[] = [];
      // 每波先派旗帜僵尸或先锋
      if (waveNum >= 2) {
        batch.push({ time: baseTime + 0.5, type: 'flag' });
      }
      for (let i = 0; i < count; i++) {
        const offset = 1.2 + (i / count) * spread + Math.random() * 1.4;
        batch.push({
          time: baseTime + offset,
          type: this.pickEndlessZombieType(waveNum),
        });
      }

      batch.sort((a, b) => a.time - b.time);
      this.endlessQueue.push(...batch);
      this.endlessQueue.sort((a, b) => a.time - b.time);

      this.endlessWaveDuration = Math.max(18, 28 - Math.min(8, waveNum * 0.6));
      this.endlessNextWaveTime = baseTime + this.endlessWaveDuration;

      const isBig = waveNum % 3 === 0;
      onHugeWave(
        isBig,
        isBig
          ? `🔥 无尽生存 · 第 ${waveNum} 波精英尸潮来袭！`
          : `🌊 无尽生存 · 第 ${waveNum} 波开始`,
      );
    }

    while (
      this.endlessQueue.length > 0 &&
      this.elapsed >= this.endlessQueue[0].time
    ) {
      const entry = this.endlessQueue.shift()!;
      const row =
        entry.row !== undefined
          ? entry.row
          : Math.floor(Math.random() * GRID_ROWS);
      onSpawn({ type: entry.type, row });
    }
  }

  private pickEndlessZombieType(wave: number): ZombieType {
    const r = Math.random();
    if (wave === 1) {
      return r < 0.72 ? 'basic' : 'conehead';
    }
    if (wave === 2) {
      if (r < 0.42) return 'basic';
      if (r < 0.78) return 'conehead';
      return 'polevaulter';
    }
    const bucketChance = Math.min(0.42, 0.1 + (wave - 2) * 0.05);
    const poleChance = Math.min(0.28, 0.14 + (wave - 2) * 0.02);
    const coneChance = 0.25;

    if (r < bucketChance) return 'buckethead';
    if (r < bucketChance + poleChance) return 'polevaulter';
    if (r < bucketChance + poleChance + coneChance) return 'conehead';
    return 'basic';
  }

  public isAllSpawned(): boolean {
    if (this.level.endless) return false;
    return this.nextSpawnIndex >= this.sortedSpawns.length;
  }

  public getProgress(): number {
    if (this.level.endless) {
      if (this.endlessWave === 0) {
        return Math.min(1, this.elapsed / Math.max(1, this.endlessNextWaveTime));
      }
      const waveStart = this.endlessNextWaveTime - this.endlessWaveDuration;
      return Math.min(1, Math.max(0, (this.elapsed - waveStart) / this.endlessWaveDuration));
    }
    return Math.min(1, this.elapsed / this.maxSpawnTime);
  }

  public getHugeWaveRatios(): number[] {
    if (this.level.endless) return [];
    return this.level.hugeWaveTimes.map((t) => Math.min(1, t / this.maxSpawnTime));
  }

  public getElapsed(): number {
    return this.elapsed;
  }
}
