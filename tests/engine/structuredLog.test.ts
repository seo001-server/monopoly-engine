import { describe, expect, it } from "vitest";

import { LogType } from "@/engine/domain/GameLog";
import { createGameState } from "@/engine/createGameState";
import { appendLog } from "@/engine/rules/log";
import { FixedClock } from "@/engine/services/SystemClock";
import { NullLogger } from "@/engine/services/LoggerImpl";

describe("structured logs", () => {
  it("appends GameLogEntry with message payload", () => {
    const state = createGameState({ seed: 1 });
    const context = {
      random: { nextInt: () => 1 },
      logger: new NullLogger(),
      clock: new FixedClock(1000),
    };

    const next = appendLog(
      state,
      context,
      LogType.ENGINE,
      "hello world",
      { foo: "bar" }
    );

    expect(next.logs).toHaveLength(1);
    expect(next.logs[0]).toEqual({
      version: 1,
      timestamp: 1000,
      type: LogType.ENGINE,
      payload: {
        foo: "bar",
        message: "hello world",
      },
    });
  });

  it("serializes game state as JSON", () => {
    const state = createGameState({ seed: 42 });

    expect(() => JSON.stringify(state)).not.toThrow();
    expect(JSON.parse(JSON.stringify(state)).seed).toBe(42);
  });
});
