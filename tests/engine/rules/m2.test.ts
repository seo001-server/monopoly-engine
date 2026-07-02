import { describe, expect, it } from "vitest";

import { gameConfig } from "@/data/config";
import { createGameState } from "@/engine/createGameState";
import { paySalary } from "@/engine/rules/economy";
import { calcMove } from "@/engine/rules/movement";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { declareBankrupt, checkVictory } from "@/engine/rules/victory";

describe("movement", () => {
  it("detects passing start", () => {
    expect(calcMove(35, 10, 40)).toEqual({
      position: 5,
      passedStartCount: 1,
    });
  });

  it("does not count start when staying before go", () => {
    expect(calcMove(10, 5, 40)).toEqual({
      position: 15,
      passedStartCount: 0,
    });
  });
});

describe("pass start salary", () => {
  it("adds configured salary", () => {
    const state = createGameState({ seed: 1 });
    const next = paySalary(state, 1);

    expect(next.players[0].money).toBe(
      gameConfig.startingMoney + gameConfig.passStartSalary
    );
  });
});

describe("victory and bankruptcy", () => {
  it("declares winner when one player remains", () => {
    let state = createGameState({ seed: 1 });

    state = declareBankrupt(state, 1);
    state = declareBankrupt(state, 3);
    state = declareBankrupt(state, 4);
    state = checkVictory(state);

    expect(state.players[0].status).toBe(
      PlayerStatus.Bankrupt
    );
    expect(state.phase).toBe(Phase.GAME_OVER);
    expect(state.victory?.winnerId).toBe(2);
  });
});
