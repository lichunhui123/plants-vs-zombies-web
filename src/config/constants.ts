export const CANVAS_WIDTH = 1020;
export const CANVAS_HEIGHT = 600;

export const GRID_ROWS = 5;
export const GRID_COLS = 9;

// 左侧屋前石砖/除草机区域 + 5x9 草坪 + 右侧人行道与僵尸进场区（与高清背景图精准对齐）
export const LAWN_X = 186;
export const LAWN_Y = 124;
export const CELL_WIDTH = 78;
export const CELL_HEIGHT = 90;

export const LAWN_WIDTH = GRID_COLS * CELL_WIDTH; // 702
export const LAWN_HEIGHT = GRID_ROWS * CELL_HEIGHT; // 450

export const ZOMBIE_SPAWN_X = LAWN_X + LAWN_WIDTH + 75;
export const HOUSE_BREACH_X = LAWN_X - 70;
export const MOWER_IDLE_X = LAWN_X - 42;

export const SUN_VALUE = 25;
export const SKY_SUN_INTERVAL = 8.5; // 秒
export const SUN_LIFETIME = 11; // 秒
export const MAX_DELTA_TIME = 0.05; // 防止切后台时间跳变

export const MAX_DECK_SIZE = 8;

export type GameState =
  | 'MENU'
  | 'SEED_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';
