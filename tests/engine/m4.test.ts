import { describe, expect, it } from "vitest";

import { CommandType } from "@/engine/commands";
import type { Command } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { EventType } from "@/engine/events/GameEvent";
import { InvalidCommandError } from "@/engine/errors/InvalidCommandError";
import {
  createGameEngine,
  createGameEngineFromState,
} from "@/engine/createGameEngine";
import { createGameState } from "@/engine/createGameState";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { getLegalCommands } from "@/engine/rules/legalCommands";
import { assignOwner } from "@/engine/rules/land";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";

function createTestEngine(
  seed = 42,
  options: { invalidCommandMode?: "throw" | "warn" } = {}
) {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
    ...options,
  });
}

describe("P1.5-2: getLegalCommands", () => {
  it("returns ROLL_DICE in WAIT_ROLL", () => {
    const engine = createTestEngine();
    const commands = engine.getLegalCommands();

    expect(commands.some((cmd) => cmd.type === CommandType.ROLL_DICE)).toBe(
      true
    );
  });

  it("returns BUY_LAND and DECLINE_BUY in BUY_DECISION", () => {
    const state = createGameState({ seed: 1 });
    const player = state.players[0]!;

    const buyState = {
      ...state,
      phase: Phase.BUY_DECISION,
      turn: { ...state.turn, currentPlayerId: player.id },
      players: state.players.map((p) =>
        p.id === player.id ? { ...p, position: 1 } : p
      ),
    };

    const commands = getLegalCommands(buyState);

    expect(commands.some((cmd) => cmd.type === CommandType.BUY_LAND)).toBe(
      true
    );
    expect(
      commands.some((cmd) => cmd.type === CommandType.DECLINE_BUY)
    ).toBe(true);
  });

  it("returns PAY_RENT in PAY_RENT phase", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 2, 1);
    state = {
      ...state,
      phase: Phase.PAY_RENT,
      turn: { ...state.turn, currentPlayerId: 1 },
      players: state.players.map((p) =>
        p.id === 1 ? { ...p, position: 1 } : p
      ),
    };

    const commands = getLegalCommands(state);

    expect(commands).toHaveLength(1);
    expect(commands[0]?.type).toBe(CommandType.PAY_RENT);
  });

  it("returns empty array in GAME_OVER", () => {
    const state = createGameState({ seed: 1 });
    const overState = { ...state, phase: Phase.GAME_OVER };

    expect(getLegalCommands(overState)).toEqual([]);
  });

  it("returns NEXT_TURN in END_TURN", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const state = engine.getState();

    if (state.phase === Phase.BUY_DECISION) {
      const player = getCurrentPlayer(state);

      engine.dispatch({
        type: CommandType.DECLINE_BUY,
        playerId: player.id,
        tileId: player.position,
      });
    }

    if (engine.getState().phase === Phase.END_TURN) {
      const commands = engine.getLegalCommands();

      expect(
        commands.some((cmd) => cmd.type === CommandType.NEXT_TURN)
      ).toBe(true);
    }
  });

  it("returns SURRENDER in WAIT_ROLL", () => {
    const engine = createTestEngine();
    const commands = engine.getLegalCommands();

    expect(
      commands.some((cmd) => cmd.type === CommandType.SURRENDER)
    ).toBe(true);
  });
});

describe("P1.5-4: InvalidCommand 策略", () => {
  it("throw 模式（默认）抛出 InvalidCommandError", () => {
    const engine = createTestEngine(42, { invalidCommandMode: "throw" });

    expect(() => {
      engine.dispatch({
        type: CommandType.BUY_LAND,
        playerId: 1,
        tileId: 1,
      });
    }).toThrow(InvalidCommandError);
  });

  it("warn 模式保持 state 不变", () => {
    const engine = createTestEngine(42, { invalidCommandMode: "warn" });
    const before = engine.getState();

    engine.dispatch({
      type: CommandType.BUY_LAND,
      playerId: 1,
      tileId: 1,
    });

    const after = engine.getState();

    expect(after.version).toBe(before.version);
    expect(after).toEqual(before);
  });

  it("InvalidCommandError 包含 phase 和 commandType", () => {
    const engine = createTestEngine(42, { invalidCommandMode: "throw" });

    try {
      engine.dispatch({
        type: CommandType.NEXT_TURN,
      });
      expect.fail("should throw");
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidCommandError);

      const invalid = error as InvalidCommandError;

      expect(invalid.phase).toBe(Phase.WAIT_ROLL);
      expect(invalid.commandType).toBe(CommandType.NEXT_TURN);
    }
  });
});

describe("P1.5-1: Event 层", () => {
  it("dispatch ROLL_DICE 后 emit DICE_ROLLED 事件", () => {
    const engine = createTestEngine();
    const collected: string[] = [];

    engine.subscribeEvents((event) => {
      collected.push(event.type);
    });

    engine.dispatch({ type: CommandType.ROLL_DICE });

    expect(collected).toContain(EventType.DICE_ROLLED);
    expect(engine.getEvents().some((e) => e.type === EventType.DICE_ROLLED)).toBe(
      true
    );
  });

  it("clearEvents 清空事件列表", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    expect(engine.getEvents().length).toBeGreaterThan(0);

    engine.clearEvents();

    expect(engine.getEvents()).toHaveLength(0);
  });

  it("事件 version 与 state version 对齐", () => {
    const engine = createTestEngine();

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const state = engine.getState();
    const events = engine.getEvents();

    expect(events.length).toBeGreaterThan(0);
    expect(events.every((e) => e.version <= state.version)).toBe(true);
  });
});

describe("P1.5-3: serialize / replay", () => {
  it("serialize 返回 JSON-safe 格式", () => {
    const engine = createTestEngine(42);

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const serialized = engine.serialize();

    expect(serialized.formatVersion).toBe("1.0");
    expect(serialized.savedAt).toBe(1000);
    expect(serialized.state.seed).toBe(42);

    const json = JSON.stringify(serialized);
    const restored = JSON.parse(json);

    expect(restored.state.id).toBe(serialized.state.id);
    expect(restored.state.version).toBe(serialized.state.version);
  });

  it("createGameEngineFromState 恢复存档状态", () => {
    const engine = createTestEngine(42);

    engine.dispatch({ type: CommandType.ROLL_DICE });

    const saved = engine.serialize();
    const restored = createGameEngineFromState(saved.state, {
      logger: new NullLogger(),
      clock: new FixedClock(2000),
    });

    expect(restored.getState()).toEqual(saved.state);
  });

  it("replay 重放 commands 得到相同终态", () => {
    const engineA = createTestEngine(42);
    const commands = [{ type: CommandType.ROLL_DICE } as const];

    engineA.dispatch(commands[0]!);
    const finalA = engineA.getState();

    const engineB = createTestEngine(42);
    const finalB = engineB.replay(commands);

    expect(finalB).toEqual(finalA);
  });

  it("replay 多步命令链确定性复现", () => {
    const commands: Command[] = [{ type: CommandType.ROLL_DICE }];

    const probe = createTestEngine(7);
    probe.dispatch({ type: CommandType.ROLL_DICE });

    const probeState = probe.getState();

    if (probeState.phase === Phase.BUY_DECISION) {
      const player = getCurrentPlayer(probeState);

      commands.push({
        type: CommandType.DECLINE_BUY,
        playerId: player.id,
        tileId: player.position,
      });
    }

    const engineA = createTestEngine(7);

    for (const command of commands) {
      engineA.dispatch(command);
    }

    const finalA = engineA.getState();

    const engineB = createTestEngine(7);
    const finalB = engineB.replay(commands);

    expect(finalB).toEqual(finalA);
  });
});
