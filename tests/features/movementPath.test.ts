import { describe, expect, it } from "vitest";

import {
  buildForwardStepPath,
  buildRingPath,
} from "@/features/board/movementPath";

describe("movementPath", () => {
  it("buildForwardStepPath walks each tile", () => {
    expect(buildForwardStepPath(0, 3, 40)).toEqual([1, 2, 3]);
  });

  it("buildRingPath wraps around the board", () => {
    expect(buildRingPath(38, 2, 40)).toEqual([39, 0, 1, 2]);
  });
});
