/** 口字形环线图：周长 = 4 × (side − 1) */
export interface GridPoint {
  readonly row: number;
  readonly col: number;
}

export interface RingBoardLayout {
  readonly gridSide: number;
  readonly gridRows: number;
  readonly gridCols: number;
}

const ringPathCache = new Map<number, readonly GridPoint[]>();

export function getBoardGridSide(tileCount: number): number {
  if ((tileCount + 4) % 4 !== 0) {
    throw new Error(
      `Ring board size must satisfy size = 4k + 4, got ${tileCount}`
    );
  }

  return tileCount / 4 + 1;
}

export function getRingBoardLayout(
  boardSize: number
): RingBoardLayout {
  const gridSide = getBoardGridSide(boardSize);

  return {
    gridSide,
    gridRows: gridSide,
    gridCols: gridSide,
  };
}

/** 顺时针口字环：左下起点 → 底 → 右 → 顶 → 左 */
function buildRingPath(
  boardSize: number
): readonly GridPoint[] {
  const cached = ringPathCache.get(boardSize);

  if (cached) {
    return cached;
  }

  const side = getBoardGridSide(boardSize);
  const max = side - 1;
  const path: GridPoint[] = [];

  for (let col = 0; col <= max; col += 1) {
    path.push({ row: max, col });
  }

  for (let row = max - 1; row >= 0; row -= 1) {
    path.push({ row, col: max });
  }

  for (let col = max - 1; col >= 0; col -= 1) {
    path.push({ row: 0, col });
  }

  for (let row = 1; row <= max - 1; row += 1) {
    path.push({ row, col: 0 });
  }

  if (path.length !== boardSize) {
    throw new Error(
      `Ring path length ${path.length} != board size ${boardSize}`
    );
  }

  ringPathCache.set(boardSize, path);

  return path;
}

export function getTileGridPosition(
  tileId: number,
  boardSize: number
): GridPoint {
  if (tileId < 0 || tileId >= boardSize) {
    throw new Error(`Tile id out of range: ${tileId}`);
  }

  return buildRingPath(boardSize)[tileId]!;
}

export function isRingPerimeterCell(
  row: number,
  col: number,
  gridSide: number
): boolean {
  const max = gridSide - 1;

  return (
    row === 0 ||
    row === max ||
    col === 0 ||
    col === max
  );
}
