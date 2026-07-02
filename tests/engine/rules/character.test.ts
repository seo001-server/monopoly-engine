import { describe, expect, it } from "vitest";

import { CHARACTERS } from "@/data/characters";
import { createGameState } from "@/engine/createGameState";
import {
  assignCharactersForGame,
  resolveCharacterAssignments,
} from "@/engine/rules/character";
import { SeededRandom } from "@/engine/services/SeededRandom";

describe("character assignment", () => {
  it("assigns unique characters for human and three AI players", () => {
    const assignments = assignCharactersForGame(
      "sun-xiaomei",
      4,
      new SeededRandom(42)
    );

    expect(assignments[1]).toBe("sun-xiaomei");

    const ids = [1, 2, 3, 4].map(
      (playerId) => assignments[playerId]
    );
    expect(new Set(ids).size).toBe(4);
    expect(ids.every((id) => id !== undefined)).toBe(true);
  });

  it("is deterministic for the same seed", () => {
    const first = assignCharactersForGame(
      "qian-furen",
      4,
      new SeededRandom(99)
    );
    const second = assignCharactersForGame(
      "qian-furen",
      4,
      new SeededRandom(99)
    );

    expect(first).toEqual(second);
  });

  it("defaults to classic four when no selection is provided", () => {
    const assignments = resolveCharacterAssignments(4);

    expect(assignments[1]).toBe("sun-xiaomei");
    expect(assignments[2]).toBe("qian-furen");
    expect(assignments[3]).toBe("atu-bo");
    expect(assignments[4]).toBe("shalong-basi");
  });

  it("applies character names in createGameState", () => {
    const state = createGameState({ seed: 1 });

    expect(state.players[0]?.name).toBe("孙小美");
    expect(state.players[0]?.characterId).toBe("sun-xiaomei");
    expect(state.players.length).toBe(4);
  });

  it("uses custom assignments when provided", () => {
    const state = createGameState({
      seed: 1,
      characterByPlayerId: {
        1: "margaret",
        2: "andre",
        3: "brad",
        4: "jennifer",
      },
    });

    expect(state.players.map((player) => player.name)).toEqual([
      "玛格丽特",
      "安德烈",
      "白瑞德",
      "珍妮佛",
    ]);
  });

  it("covers all twelve RM3 characters in the roster", () => {
    expect(CHARACTERS).toHaveLength(12);
  });
});
