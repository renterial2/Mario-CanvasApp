// ============================================================
// LevelData.ts – World 1-1 tile map and entity spawn data
// Faithful recreation of the 1985 Nintendo NES Super Mario Bros
// World 1-1 layout (212 columns × 15 rows)
// ============================================================

export const TILE_SIZE = 16;   // pixels per tile (NES native)
export const LEVEL_COLS = 212;
export const LEVEL_ROWS = 15;

// Ground rows: row 13 = ground surface, row 14 = underground fill
// Play area: rows 0–12
// Sky rows: 0–11, Ground: 12–14

export const enum TileType {
  EMPTY    = 0,
  GROUND   = 1,   // solid brown/grey ground
  BRICK    = 2,   // breakable brick (becomes 0 when big Mario hits)
  QCOIN    = 3,   // ? block containing a coin
  QPOWER   = 4,   // ? block containing a power-up (mushroom or flower)
  USED     = 5,   // spent ? block
  PIPE_TL  = 6,   // pipe top-left
  PIPE_TR  = 7,   // pipe top-right
  PIPE_BL  = 8,   // pipe body-left
  PIPE_BR  = 9,   // pipe body-right
  STAIR    = 10,  // staircase / castle solid block
  CASTLE   = 11,  // castle block (end)
  FLAG     = 12,  // flagpole marker column
}

export interface EnemySpawn {
  kind: 'goomba' | 'koopa';
  col: number;     // tile column
  row: number;     // tile row (bottom of enemy)
  dir: -1 | 1;    // initial direction (-1 = left)
}

export interface BackgroundDecor {
  kind: 'cloud' | 'hill' | 'bush';
  x: number;    // pixel x
  y: number;    // pixel y
  size: 1 | 2 | 3;
}

export type TileGrid = number[][];

/**
 * Build the World 1-1 tile grid.
 * Returns a 2D array: grid[row][col].
 */
export function buildWorld11(): TileGrid {
  // Initialise all cells to EMPTY
  const grid: TileGrid = Array.from({ length: LEVEL_ROWS }, () =>
    new Array(LEVEL_COLS).fill(TileType.EMPTY)
  );

  const set = (row: number, col: number, tile: TileType) => {
    if (row >= 0 && row < LEVEL_ROWS && col >= 0 && col < LEVEL_COLS) {
      grid[row][col] = tile;
    }
  };

  // ── Ground (rows 13–14 run the full width) ──────────────────────
  for (let c = 0; c < LEVEL_COLS; c++) {
    set(13, c, TileType.GROUND);
    set(14, c, TileType.GROUND);
  }

  // ── Row 12 ground fill (used by staircase and under-pipe areas) ──
  // Left start fill
  for (let c = 0; c < LEVEL_COLS; c++) {
    set(12, c, TileType.GROUND);
  }

  // ── Open sky above ground (clear row 12 for most of the level) ──
  for (let c = 0; c < 198; c++) {
    grid[12][c] = TileType.EMPTY;
  }

  // ── First block cluster (cols 16–24, rows 8 & 4) ─────────────────
  set(8, 16, TileType.QCOIN);     // ? coin
  set(8, 18, TileType.QPOWER);    // ? mushroom → flower
  set(8, 20, TileType.QCOIN);     // ? coin
  set(4, 20, TileType.QCOIN);     // ? coin (high block)
  set(8, 21, TileType.BRICK);
  set(8, 22, TileType.BRICK);
  set(8, 23, TileType.BRICK);
  set(8, 24, TileType.QCOIN);     // ? coin

  // ── Pipe 1 (cols 28-29, height 2 above ground = rows 11-12) ──────
  set(11, 28, TileType.PIPE_TL); set(11, 29, TileType.PIPE_TR);
  set(12, 28, TileType.PIPE_BL); set(12, 29, TileType.PIPE_BR);

  // ── Pipe 2 (cols 38-39, height 3 = rows 10-12) ───────────────────
  set(10, 38, TileType.PIPE_TL); set(10, 39, TileType.PIPE_TR);
  set(11, 38, TileType.PIPE_BL); set(11, 39, TileType.PIPE_BR);
  set(12, 38, TileType.PIPE_BL); set(12, 39, TileType.PIPE_BR);

  // ── Pipe 3 / Underground entrance (cols 46-47, height 4 = rows 9-12) ──
  set(9,  46, TileType.PIPE_TL); set(9,  47, TileType.PIPE_TR);
  set(10, 46, TileType.PIPE_BL); set(10, 47, TileType.PIPE_BR);
  set(11, 46, TileType.PIPE_BL); set(11, 47, TileType.PIPE_BR);
  set(12, 46, TileType.PIPE_BL); set(12, 47, TileType.PIPE_BR);

  // ── Elevated platform cluster (cols 49–56, rows 4 & 8) ───────────
  set(4, 49, TileType.BRICK);
  set(4, 50, TileType.BRICK);
  set(4, 51, TileType.BRICK);
  set(4, 52, TileType.BRICK);
  set(4, 53, TileType.BRICK);
  set(4, 54, TileType.BRICK);
  set(4, 55, TileType.BRICK);
  set(4, 56, TileType.BRICK);
  // Row-8 layer below elevated
  set(8, 49, TileType.BRICK);
  set(8, 50, TileType.QCOIN);
  set(8, 51, TileType.BRICK);
  set(8, 52, TileType.BRICK);
  set(8, 53, TileType.QCOIN);
  set(8, 54, TileType.BRICK);

  // ── Pipe 4 (cols 57-58, height 4 = rows 9-12) ────────────────────
  set(9,  57, TileType.PIPE_TL); set(9,  57+1, TileType.PIPE_TR);
  set(10, 57, TileType.PIPE_BL); set(10, 57+1, TileType.PIPE_BR);
  set(11, 57, TileType.PIPE_BL); set(11, 57+1, TileType.PIPE_BR);
  set(12, 57, TileType.PIPE_BL); set(12, 57+1, TileType.PIPE_BR);

  // ── Second block cluster (cols 64–68, row 4) ─────────────────────
  set(4, 64, TileType.BRICK);
  set(4, 65, TileType.BRICK);
  set(4, 66, TileType.BRICK);
  set(4, 67, TileType.BRICK);
  set(4, 68, TileType.BRICK);

  // ── Third block cluster (cols 77–85, rows 4 & 8) ─────────────────
  set(8, 77, TileType.BRICK);
  set(8, 78, TileType.QCOIN);
  set(8, 79, TileType.BRICK);
  set(4, 80, TileType.BRICK);
  set(4, 81, TileType.BRICK);
  set(4, 82, TileType.BRICK);
  set(4, 83, TileType.BRICK);
  set(4, 84, TileType.BRICK);
  set(8, 84, TileType.BRICK);
  set(8, 85, TileType.QPOWER);
  set(8, 86, TileType.BRICK);

  // ── Pipe 5 – near mid-level (cols 87-88, height 2) ───────────────
  set(11, 87, TileType.PIPE_TL); set(11, 88, TileType.PIPE_TR);
  set(12, 87, TileType.PIPE_BL); set(12, 88, TileType.PIPE_BR);

  // ── Fourth block cluster (cols 92–98) ────────────────────────────
  set(8, 92, TileType.BRICK);
  set(8, 93, TileType.BRICK);
  set(8, 94, TileType.QCOIN);
  set(8, 95, TileType.BRICK);
  set(8, 96, TileType.BRICK);
  set(4, 94, TileType.QCOIN);
  set(4, 95, TileType.BRICK);

  // ── Mid-level platform (cols 107–112, row 8) ─────────────────────
  set(8, 107, TileType.BRICK);
  set(8, 108, TileType.BRICK);
  set(8, 109, TileType.QCOIN);
  set(8, 110, TileType.BRICK);
  set(8, 111, TileType.QPOWER);
  set(8, 112, TileType.BRICK);

  // ── Suspended row-4 bricks (cols 118–124) ────────────────────────
  for (let c = 118; c <= 124; c++) {
    set(4, c, TileType.BRICK);
  }
  set(8, 119, TileType.QCOIN);
  set(8, 120, TileType.BRICK);
  set(8, 121, TileType.BRICK);

  // ── Pipe 6 (cols 134-135, height 3) ──────────────────────────────
  set(10, 134, TileType.PIPE_TL); set(10, 135, TileType.PIPE_TR);
  set(11, 134, TileType.PIPE_BL); set(11, 135, TileType.PIPE_BR);
  set(12, 134, TileType.PIPE_BL); set(12, 135, TileType.PIPE_BR);

  // ── Block cluster near end (cols 149–159) ────────────────────────
  set(8, 149, TileType.BRICK);
  set(8, 150, TileType.QCOIN);
  set(8, 151, TileType.BRICK);
  set(8, 152, TileType.QCOIN);
  set(8, 153, TileType.BRICK);
  set(8, 154, TileType.BRICK);
  set(8, 155, TileType.QCOIN);
  set(8, 156, TileType.BRICK);
  set(4, 155, TileType.QPOWER);
  set(4, 156, TileType.BRICK);
  set(4, 157, TileType.BRICK);

  // ── Final pipe (cols 163-164, height 2) ──────────────────────────
  set(11, 163, TileType.PIPE_TL); set(11, 164, TileType.PIPE_TR);
  set(12, 163, TileType.PIPE_BL); set(12, 164, TileType.PIPE_BR);

  // ── Pre-staircase blocks (cols 168–174) ──────────────────────────
  set(8, 168, TileType.BRICK);
  set(8, 169, TileType.BRICK);
  set(8, 170, TileType.QCOIN);
  set(8, 171, TileType.BRICK);
  set(8, 172, TileType.QCOIN);
  set(8, 173, TileType.BRICK);
  set(4, 169, TileType.BRICK);
  set(4, 170, TileType.BRICK);
  set(4, 171, TileType.QCOIN);

  // ── Staircase approach (cols 198–205) ────────────────────────────
  //   Step heights increase by 1 tile per column (8-step pyramid)
  for (let step = 0; step < 8; step++) {
    const col = 198 + step;
    for (let r = (13 - step); r <= 12; r++) {
      set(r, col, TileType.STAIR);
    }
  }

  // ── Gap between staircase and castle staircase (cols 206) ────────
  // (naturally open)

  // ── Descending castle staircase (cols 207–210) ───────────────────
  for (let step = 0; step < 4; step++) {
    const col = 207 + step;
    for (let r = (10 + step); r <= 12; r++) {
      set(r, col, TileType.STAIR);
    }
  }

  // ── Flagpole column (col 206) ────────────────────────────────────
  for (let r = 3; r <= 12; r++) {
    set(r, 206, TileType.FLAG);
  }
  set(12, 206, TileType.STAIR); // base

  // ── Castle blocks (cols 211–211) ─────────────────────────────────
  for (let r = 7; r <= 12; r++) {
    set(r, 211, TileType.CASTLE);
  }

  return grid;
}

/** Enemy spawn definitions for World 1-1 */
export function getEnemySpawns(): EnemySpawn[] {
  return [
    { kind: 'goomba', col: 22,  row: 12, dir: -1 },
    { kind: 'goomba', col: 35,  row: 12, dir: -1 },
    { kind: 'goomba', col: 37,  row: 12, dir: -1 },
    { kind: 'goomba', col: 63,  row: 12, dir: -1 },
    { kind: 'goomba', col: 65,  row: 12, dir: -1 },
    { kind: 'goomba', col: 90,  row: 12, dir: -1 },
    { kind: 'goomba', col: 92,  row: 12, dir: -1 },
    { kind: 'koopa',  col: 112, row: 12, dir: -1 },
    { kind: 'goomba', col: 130, row: 12, dir: -1 },
    { kind: 'goomba', col: 132, row: 12, dir: -1 },
    { kind: 'goomba', col: 145, row: 12, dir: -1 },
    { kind: 'koopa',  col: 158, row: 12, dir: -1 },
    { kind: 'goomba', col: 178, row: 12, dir: -1 },
    { kind: 'goomba', col: 180, row: 12, dir: -1 },
    { kind: 'goomba', col: 182, row: 12, dir: -1 },
  ];
}

/** Static background decoration positions for World 1-1 */
export function getBackgroundDecors(): BackgroundDecor[] {
  return [
    // Clouds
    { kind: 'cloud', x: 48,  y: 24,  size: 2 },
    { kind: 'cloud', x: 176, y: 8,   size: 1 },
    { kind: 'cloud', x: 288, y: 24,  size: 3 },
    { kind: 'cloud', x: 528, y: 16,  size: 2 },
    { kind: 'cloud', x: 672, y: 8,   size: 1 },
    { kind: 'cloud', x: 832, y: 24,  size: 2 },
    { kind: 'cloud', x: 992, y: 16,  size: 3 },
    { kind: 'cloud', x: 1168, y: 8,  size: 1 },
    { kind: 'cloud', x: 1360, y: 24, size: 2 },
    { kind: 'cloud', x: 1568, y: 8,  size: 1 },
    { kind: 'cloud', x: 1760, y: 24, size: 3 },
    { kind: 'cloud', x: 2000, y: 16, size: 2 },
    { kind: 'cloud', x: 2240, y: 8,  size: 1 },
    { kind: 'cloud', x: 2400, y: 24, size: 2 },
    // Hills
    { kind: 'hill',  x: 0,   y: 192, size: 2 },
    { kind: 'hill',  x: 192, y: 192, size: 1 },
    { kind: 'hill',  x: 512, y: 192, size: 3 },
    { kind: 'hill',  x: 896, y: 192, size: 2 },
    { kind: 'hill',  x: 1280, y: 192, size: 1 },
    { kind: 'hill',  x: 1600, y: 192, size: 2 },
    // Bushes
    { kind: 'bush',  x: 128, y: 208, size: 2 },
    { kind: 'bush',  x: 384, y: 208, size: 1 },
    { kind: 'bush',  x: 640, y: 208, size: 3 },
    { kind: 'bush',  x: 1024, y: 208, size: 2 },
    { kind: 'bush',  x: 1440, y: 208, size: 1 },
    { kind: 'bush',  x: 1856, y: 208, size: 2 },
  ];
}

/** Solid tile check helper */
export function isSolidTile(t: number): boolean {
  return t === TileType.GROUND  ||
         t === TileType.BRICK   ||
         t === TileType.QCOIN   ||
         t === TileType.QPOWER  ||
         t === TileType.USED    ||
         t === TileType.PIPE_TL ||
         t === TileType.PIPE_TR ||
         t === TileType.PIPE_BL ||
         t === TileType.PIPE_BR ||
         t === TileType.STAIR   ||
         t === TileType.CASTLE  ||
         t === TileType.FLAG;
}
