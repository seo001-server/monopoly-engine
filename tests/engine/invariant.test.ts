import { describe, expect, it } from "vitest";

import { Phase } from "@/engine/domain/Phase";
import { createGameState } from "@/engine/createGameState";
import { assignOwner } from "@/engine/rules/land";
import {
  assertInvariants,
  InvariantViolationError,
} from "@/engine/utils/invariant";

describe("invariants", () => {
  it("accepts a valid initial state", () => {
    expect(() => assertInvariants(createGameState({ seed: 1 }))).not.toThrow();
  });

  it("accepts consistent ownership", () => {
    const state = assignOwner(createGameState({ seed: 1 }), 1, 1);

    expect(() => assertInvariants(state)).not.toThrow();
  });

  it("rejects broken ownership index", () => {
    const broken = assignOwner(createGameState({ seed: 1 }), 1, 1);
    const player = broken.players[0];

    const invalid = {
      ...broken,
      players: [
        {
          ...player,
          ownedTileIds: [],
        },
        broken.players[1],
      ],
    };

    expect(() => assertInvariants(invalid)).toThrow(
      InvariantViolationError
    );
  });

  it("rejects invalid version increments", () => {
    const state = createGameState({ seed: 1 });

    expect(() => assertInvariants(state, 5)).toThrow(
      InvariantViolationError
    );
  });

  it("requires victory when phase is GAME_OVER", () => {
    const state = {
      ...createGameState({ seed: 1 }),
      phase: Phase.GAME_OVER,
    };

    expect(() => assertInvariants(state)).toThrow(
      InvariantViolationError
    );
  });
});
