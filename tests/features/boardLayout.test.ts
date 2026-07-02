import { describe, expect, it } from "vitest";

import { gameConfig } from "@/data/config";

import {
  getBoardGridSide,
  getRingBoardLayout,
  getTileGridPosition,
  isRingPerimeterCell,
} from "@/features/board/boardLayout";

describe("ring board layout", () => {
  it("uses a 12×12 grid for 44 tiles", () => {
    const layout = getRingBoardLayout(gameConfig.boardSize);

    expect(getBoardGridSide(gameConfig.boardSize)).toBe(12);
    expect(layout.gridRows).toBe(12);
    expect(layout.gridCols).toBe(12);
  });

  it("places every tile on the outer ring", () => {
    const size = gameConfig.boardSize;
    const gridSide = getBoardGridSide(size);

    for (let tileId = 0; tileId < size; tileId += 1) {
      const point = getTileGridPosition(tileId, size);

      expect(
        isRingPerimeterCell(
          point.row,
          point.col,
          gridSide
        )
      ).toBe(true);
    }
  });

  it("maps tile ids in path order around corners", () => {
    const size = gameConfig.boardSize;
    const gridSide = getBoardGridSide(size);
    const max = gridSide - 1;

    expect(getTileGridPosition(0, size)).toEqual({
      row: max,
      col: 0,
    });
    expect(getTileGridPosition(11, size)).toEqual({
      row: max,
      col: max,
    });
    expect(getTileGridPosition(22, size)).toEqual({
      row: 0,
      col: max,
    });
    expect(getTileGridPosition(33, size)).toEqual({
      row: 0,
      col: 0,
    });
    expect(getTileGridPosition(43, size)).toEqual({
      row: max - 1,
      col: 0,
    });
  });

  it("uses unique grid cells within bounds", () => {
    const size = gameConfig.boardSize;
    const gridSide = getBoardGridSide(size);
    const max = gridSide - 1;
    const seen = new Set<string>();

    for (let tileId = 0; tileId < size; tileId += 1) {
      const point = getTileGridPosition(tileId, size);

      expect(point.row).toBeGreaterThanOrEqual(0);
      expect(point.row).toBeLessThanOrEqual(max);
      expect(point.col).toBeGreaterThanOrEqual(0);
      expect(point.col).toBeLessThanOrEqual(max);

      const key = `${point.row},${point.col}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});
