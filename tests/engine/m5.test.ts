import { describe, expect, it } from "vitest";

import { CommandType } from "@/engine/commands";
import { createGameEngine } from "@/engine/createGameEngine";
import type { SerializedGame } from "@/engine/SerializedGame";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";

function createTestEngine(seed = 42) {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });
}

describe("P2-A1: command history + serialize", () => {
  it("records top-level dispatches in command history", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    expect(engine.getCommandHistory()).toHaveLength(1);
    expect(engine.getCommandHistory()[0]?.type).toBe(
      CommandType.ROLL_DICE
    );
  });

  it("serialize includes commandHistory", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const saved = engine.serialize();

    expect(saved.commandHistory).toHaveLength(1);
    expect(saved.commandHistory?.[0]?.type).toBe(
      CommandType.ROLL_DICE
    );
  });
});

describe("P2-A2: exportReplay", () => {
  it("exportReplay returns initialState + commands", () => {
    const engine = createTestEngine(7);

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const replay = engine.exportReplay();

    expect(replay.replayVersion).toBe("1.0");
    expect(replay.initialState.seed).toBe(7);
    expect(replay.commands).toHaveLength(1);
    expect(replay.events?.length).toBeGreaterThan(0);
  });

  it("replay from export reproduces final state", () => {
    const engineA = createTestEngine(42);

    engineA.dispatch({ type: CommandType.ROLL_DICE });
    const exported = engineA.exportReplay();

    const engineB = createGameEngine({
      seed: 42,
      initialState: exported.initialState,
      logger: new NullLogger(),
      clock: new FixedClock(1000),
    });

    const finalB = engineB.replay(exported.commands);

    expect(finalB).toEqual(engineA.getState());
  });
});

describe("P2-A1: SerializedGame shape", () => {
  it("is JSON round-trippable", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const saved = engine.serialize();
    const parsed = JSON.parse(
      JSON.stringify(saved)
    ) as SerializedGame;

    expect(parsed.formatVersion).toBe("1.0");
    expect(parsed.state.version).toBe(saved.state.version);
  });
});
