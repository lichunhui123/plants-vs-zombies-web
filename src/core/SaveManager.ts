const STORAGE_KEY = 'pvz_web_save_v1';

export interface LeaderboardEntry {
  id: string;
  levelName: string;
  isEndless: boolean;
  victory: boolean;
  wave: number;
  zombiesDefeated: number;
  sunCollected: number;
  elapsedSeconds: number;
  timestamp: number;
}

export interface SaveData {
  unlockedLevel: number;
  completedLevels: number[];
  endlessBestWave: number;
  endlessBestKills: number;
  autoCollectSun: boolean;
  sfxVolume: number;
  bgmVolume: number;
  leaderboard: LeaderboardEntry[];
}

export class SaveManager {
  public load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          unlockedLevel: 1,
          completedLevels: [],
          endlessBestWave: 0,
          endlessBestKills: 0,
          autoCollectSun: false,
          sfxVolume: 1,
          bgmVolume: 0.7,
          leaderboard: [],
        };
      }
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
        completedLevels: Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels
          : [],
        endlessBestWave: Math.max(0, Number(parsed.endlessBestWave) || 0),
        endlessBestKills: Math.max(0, Number(parsed.endlessBestKills) || 0),
        autoCollectSun: Boolean(parsed.autoCollectSun),
        sfxVolume:
          typeof parsed.sfxVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.sfxVolume))
            : 1,
        bgmVolume:
          typeof parsed.bgmVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.bgmVolume))
            : 0.7,
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      };
    } catch {
      return {
        unlockedLevel: 1,
        completedLevels: [],
        endlessBestWave: 0,
        endlessBestKills: 0,
        autoCollectSun: false,
        sfxVolume: 1,
        bgmVolume: 0.7,
        leaderboard: [],
      };
    }
  }

  private persist(data: SaveData): SaveData {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // 忽略隐私模式下 localStorage 不可写
    }
    return data;
  }

  public setAutoCollectSun(enabled: boolean): SaveData {
    const data = this.load();
    data.autoCollectSun = enabled;
    return this.persist(data);
  }

  public setAudioVolumes(sfxVolume: number, bgmVolume: number): SaveData {
    const data = this.load();
    data.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    data.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    return this.persist(data);
  }

  public markLevelCompleted(levelId: number, maxLevelId: number): SaveData {
    const data = this.load();
    if (!data.completedLevels.includes(levelId)) {
      data.completedLevels.push(levelId);
    }
    data.unlockedLevel = Math.min(
      maxLevelId,
      Math.max(data.unlockedLevel, levelId + 1),
    );
    return this.persist(data);
  }

  public recordEndlessBest(wave: number, kills: number): SaveData {
    const data = this.load();
    data.endlessBestWave = Math.max(data.endlessBestWave, wave);
    data.endlessBestKills = Math.max(data.endlessBestKills, kills);
    return this.persist(data);
  }

  public addLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id' | 'timestamp'>): SaveData {
    const data = this.load();
    const record: LeaderboardEntry = {
      ...entry,
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    data.leaderboard.push(record);
    // 按击杀数与波数综合降序，仅保留前 12 条精选战绩
    data.leaderboard.sort((a, b) => {
      if (b.wave !== a.wave) return b.wave - a.wave;
      if (b.zombiesDefeated !== a.zombiesDefeated) {
        return b.zombiesDefeated - a.zombiesDefeated;
      }
      return b.timestamp - a.timestamp;
    });
    data.leaderboard = data.leaderboard.slice(0, 12);
    return this.persist(data);
  }
}
