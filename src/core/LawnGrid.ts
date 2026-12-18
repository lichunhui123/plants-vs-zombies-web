import {
  CELL_HEIGHT,
  CELL_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  LAWN_X,
  LAWN_Y,
} from '../config/constants';
import type { PlantType } from '../config/plants';
import type { Plant } from '../entities/Plant';

export interface GridCell {
  row: number;
  col: number;
}

export class LawnGrid {
  public rows = GRID_ROWS;
  public readonly cols = GRID_COLS;
  public lawnY = LAWN_Y;
  public cellHeight = CELL_HEIGHT;

  private cells: (Plant | null)[][] = [];
  private lilyPads: (Plant | null)[][] = [];
  private graves: boolean[][] = [];
  private waterRowSet = new Set<number>();

  constructor() {
    this.configure(GRID_ROWS, []);
  }

  public configure(rows: number, waterRows: number[] = []): void {
    this.rows = rows;
    this.waterRowSet = new Set(waterRows);
    // 6 行泳池模式略微压缩行高以契合 1020x600 舞台
    this.lawnY = rows === 6 ? 114 : LAWN_Y;
    this.cellHeight = rows === 6 ? 76 : CELL_HEIGHT;

    this.cells = Array.from({ length: rows }, () =>
      Array.from({ length: this.cols }, () => null),
    );
    this.lilyPads = Array.from({ length: rows }, () =>
      Array.from({ length: this.cols }, () => null),
    );
    this.graves = Array.from({ length: rows }, () =>
      Array.from({ length: this.cols }, () => false),
    );
  }

  public get lawnHeight(): number {
    return this.rows * this.cellHeight;
  }

  public clear(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells[r][c] = null;
        this.lilyPads[r][c] = null;
        this.graves[r][c] = false;
      }
    }
  }

  public isInside(row: number, col: number): boolean {
    return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
  }

  public isWaterRow(row: number): boolean {
    return this.waterRowSet.has(row);
  }

  public isWaterCell(row: number, col: number): boolean {
    return this.isInside(row, col) && this.waterRowSet.has(row);
  }

  public pixelToCell(x: number, y: number): GridCell | null {
    const col = Math.floor((x - LAWN_X) / CELL_WIDTH);
    const row = Math.floor((y - this.lawnY) / this.cellHeight);
    if (!this.isInside(row, col)) return null;
    return { row, col };
  }

  public cellToCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: LAWN_X + col * CELL_WIDTH + CELL_WIDTH / 2,
      y: this.lawnY + row * this.cellHeight + this.cellHeight / 2,
    };
  }

  public getPlant(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    return this.cells[row][col];
  }

  public getLilyPad(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    return this.lilyPads[row][col];
  }

  /** 获取该格优先受击/被啃食的目标（先啃荷叶上的植物，再啃荷叶） */
  public getTargetPlant(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    return this.cells[row][col] ?? this.lilyPads[row][col];
  }

  public hasGrave(row: number, col: number): boolean {
    if (!this.isInside(row, col)) return false;
    return this.graves[row][col];
  }

  public placeGrave(row: number, col: number): boolean {
    if (
      !this.isInside(row, col) ||
      this.isWaterRow(row) ||
      this.cells[row][col] !== null ||
      this.graves[row][col]
    ) {
      return false;
    }
    this.graves[row][col] = true;
    return true;
  }

  public removeGrave(row: number, col: number): boolean {
    if (!this.isInside(row, col) || !this.graves[row][col]) return false;
    this.graves[row][col] = false;
    return true;
  }

  public getAllGraves(): GridCell[] {
    const result: GridCell[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.graves[r][c]) result.push({ row: r, col: c });
      }
    }
    return result;
  }

  public canPlace(row: number, col: number, plantType?: PlantType): boolean {
    if (!this.isInside(row, col)) return false;
    const isWater = this.isWaterRow(row);

    if (plantType === 'lilypad') {
      return isWater && this.lilyPads[row][col] === null && this.cells[row][col] === null;
    }

    if (plantType === 'tanglekelp') {
      return isWater && this.lilyPads[row][col] === null && this.cells[row][col] === null;
    }

    if (plantType === 'gravebuster') {
      return !isWater && this.cells[row][col] === null && this.graves[row][col];
    }

    // 陆地植物：水路必须先铺荷叶，且不能重复种植
    if (isWater) {
      return this.lilyPads[row][col] !== null && this.cells[row][col] === null;
    }

    return this.cells[row][col] === null && !this.graves[row][col];
  }

  public placePlant(row: number, col: number, plant: Plant): boolean {
    if (!this.canPlace(row, col, plant.type)) return false;
    if (plant.type === 'lilypad') {
      this.lilyPads[row][col] = plant;
    } else {
      this.cells[row][col] = plant;
    }
    return true;
  }

  public removePlant(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    if (this.cells[row][col] !== null) {
      const existing = this.cells[row][col];
      this.cells[row][col] = null;
      return existing;
    }
    if (this.lilyPads[row][col] !== null) {
      const pad = this.lilyPads[row][col];
      this.lilyPads[row][col] = null;
      return pad;
    }
    return null;
  }

  public removeSpecificPlant(plant: Plant): void {
    if (!this.isInside(plant.row, plant.col)) return;
    if (this.cells[plant.row][plant.col] === plant) {
      this.cells[plant.row][plant.col] = null;
    } else if (this.lilyPads[plant.row][plant.col] === plant) {
      this.lilyPads[plant.row][plant.col] = null;
    }
  }

  public getAllPlants(): Plant[] {
    const result: Plant[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const pad = this.lilyPads[r][c];
        if (pad) result.push(pad);
        const plant = this.cells[r][c];
        if (plant) result.push(plant);
      }
    }
    return result;
  }
}
