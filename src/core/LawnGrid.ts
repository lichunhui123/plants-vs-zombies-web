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
  private cells: (Plant | null)[][];
  private graves: boolean[][];

  constructor() {
    this.cells = Array.from({ length: GRID_ROWS }, () =>
      Array.from({ length: GRID_COLS }, () => null),
    );
    this.graves = Array.from({ length: GRID_ROWS }, () =>
      Array.from({ length: GRID_COLS }, () => false),
    );
  }

  public clear(): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        this.cells[r][c] = null;
        this.graves[r][c] = false;
      }
    }
  }

  public isInside(row: number, col: number): boolean {
    return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
  }

  public pixelToCell(x: number, y: number): GridCell | null {
    const col = Math.floor((x - LAWN_X) / CELL_WIDTH);
    const row = Math.floor((y - LAWN_Y) / CELL_HEIGHT);
    if (!this.isInside(row, col)) return null;
    return { row, col };
  }

  public cellToCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: LAWN_X + col * CELL_WIDTH + CELL_WIDTH / 2,
      y: LAWN_Y + row * CELL_HEIGHT + CELL_HEIGHT / 2,
    };
  }

  public getPlant(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    return this.cells[row][col];
  }

  public hasGrave(row: number, col: number): boolean {
    if (!this.isInside(row, col)) return false;
    return this.graves[row][col];
  }

  public placeGrave(row: number, col: number): boolean {
    if (!this.isInside(row, col) || this.cells[row][col] !== null || this.graves[row][col]) {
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
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (this.graves[r][c]) result.push({ row: r, col: c });
      }
    }
    return result;
  }

  public canPlace(row: number, col: number, plantType?: PlantType): boolean {
    if (!this.isInside(row, col) || this.cells[row][col] !== null) return false;
    if (plantType === 'gravebuster') {
      return this.graves[row][col];
    }
    return !this.graves[row][col];
  }

  public placePlant(row: number, col: number, plant: Plant): boolean {
    if (!this.canPlace(row, col, plant.type)) return false;
    this.cells[row][col] = plant;
    return true;
  }

  public removePlant(row: number, col: number): Plant | null {
    if (!this.isInside(row, col)) return null;
    const existing = this.cells[row][col];
    this.cells[row][col] = null;
    return existing;
  }

  public getAllPlants(): Plant[] {
    const result: Plant[] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const plant = this.cells[r][c];
        if (plant) result.push(plant);
      }
    }
    return result;
  }
}
