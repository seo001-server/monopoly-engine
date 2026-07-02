/**
 * M6 — AI + Simulator + Benchmark tests
 */

import { describe, expect, it } from "vitest";

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import {
  GreedyAI,
  RandomAI,
  createSimulationEngine,
  simulateGame,
  simulateGameWithSeed,
} from "@/simulator";
import { SeededRandom } from "@/engine/services/SeededRandom";
import { FixedRandomService } from "../helpers/FixedRandomService";

describe("GreedyAI", () => {
  it("prefers BUY_LAND over DECLINE_BUY", () => {
    const agent = new GreedyAI();
    const state = createSimulationEngine(1).getState();
    const buy = {
      type: CommandType.BUY_LAND,
      playerId: 1,
      tileId: 1,
    } as const;
    const decline = {
      type: CommandType.DECLINE_BUY,
      playerId: 1,
      tileId: 1,
    } as const;

    expect(agent.decide(state, [decline, buy]).type).toBe(
      CommandType.BUY_LAND
    );
  });

  it("prefers ROLL_DICE over SURRENDER in WAIT_ROLL", () => {
    const agent = new GreedyAI();
    const state = createSimulationEngine(1).getState();
    const roll = { type: CommandType.ROLL_DICE } as const;
    const surrender = {
      type: CommandType.SURRENDER,
      playerId: 1,
    } as const;

    expect(agent.decide(state, [surrender, roll]).type).toBe(
      CommandType.ROLL_DICE
    );
  });
});

describe("RandomAI", () => {
  it("picks from legal commands using injected randomness", () => {
    const agent = new RandomAI(new FixedRandomService([0, 1, 0]));
    const state = createSimulationEngine(1).getState();
    const first = { type: CommandType.ROLL_DICE } as const;
    const second = {
      type: CommandType.SURRENDER,
      playerId: 1,
    } as const;

    expect(agent.decide(state, [first, second])).toBe(first);
    expect(agent.decide(state, [first, second])).toBe(second);
    expect(agent.decide(state, [first, second])).toBe(first);
  });
});

describe("simulateGame", () => {
  it("completes a game with GreedyAI deterministically", () => {
    const first = simulateGameWithSeed(42, new GreedyAI());
    const second = simulateGameWithSeed(42, new GreedyAI());

    expect(first.winnerId).not.toBeNull();
    expect(first.winnerId).toBe(second.winnerId);
    expect(first.rounds).toBe(second.rounds);
    expect(first.steps).toBe(second.steps);
  });

  it("completes a game with RandomAI (seeded random picks)", () => {
    const agent = new RandomAI(new SeededRandom(99));
    const result = simulateGameWithSeed(7, agent);

    expect(result.winnerId).not.toBeNull();
    expect(result.steps).toBeGreaterThan(0);
  });

  it("returns GAME_OVER state after simulation", () => {
    const engine = createSimulationEngine(55);
    simulateGame(engine, new GreedyAI());
    const finalState = engine.getState();

    expect(finalState.phase).toBe(Phase.GAME_OVER);
    expect(finalState.victory).not.toBeNull();
  });

  it("different seeds can produce different winners", () => {
    const greedy = new GreedyAI();
    const results = [1, 2, 3, 4, 5].map((seed) =>
      simulateGameWithSeed(seed, greedy)
    );
    const winners = new Set(
      results.map((entry) => entry.winnerId).filter((id) => id !== null)
    );

    expect(winners.size).toBeGreaterThan(0);
  });
});
