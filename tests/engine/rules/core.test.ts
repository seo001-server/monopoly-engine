import { describe, expect, it } from "vitest";

import { Phase } from "@/engine/domain/Phase";
import { createGameState } from "@/engine/createGameState";
import { rollDice } from "@/engine/rules/dice";
import { movePlayer } from "@/engine/rules/movement";
import { nextTurn } from "@/engine/rules/turn";

import { FixedRandomService } from "../../helpers/FixedRandomService";

describe("dice rule", () => {
  it("records dice totals from injected random values", () => {
    const state = createGameState({ seed: 1 });
    const next = rollDice(state, {
      random: new FixedRandomService([3, 4]),
    });

    expect(next.dice).toEqual({
      lastRoll: [3, 4],
      isDouble: false,
      total: 7,
    });
  });
});

describe("movement rule", () => {
  it("wraps position around the board", () => {
    const state = createGameState({ seed: 1 });
    const moved = movePlayer(state, 1, 3);

    expect(moved.players[0].position).toBe(3);
  });
});

describe("turn rule", () => {
  it("advances to the next player and round", () => {
    let state = createGameState({ seed: 1 });

    for (let step = 1; step <= 4; step += 1) {
      state = nextTurn(state);

      if (step < 4) {
        expect(state.turn.currentPlayerId).toBe(step + 1);
        expect(state.turn.round).toBe(1);
      }
    }

    expect(state.turn.currentPlayerId).toBe(1);
    expect(state.turn.round).toBe(2);
    expect(state.phase).toBe(Phase.WAIT_ROLL);
    expect(state.dice).toBeNull();
  });
});
