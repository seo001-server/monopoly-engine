import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { createGameEngine } from "@/engine/createGameEngine";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";

import type { AIAgent } from "./AIAgent";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";

export interface SimulateGameOptions {
  readonly maxSteps?: number;
  /** 现金低于此值时优先投降，加速模拟收尾 */
  readonly surrenderThreshold?: number;
}

export interface SimulateGameResult {
  readonly seed: number;
  readonly winnerId: number | null;
  readonly reason: string | null;
  readonly rounds: number;
  readonly steps: number;
  readonly durationMs: number;
}

const DEFAULT_MAX_STEPS = 50_000;
const DEFAULT_SURRENDER_THRESHOLD = 15_000;

export function createSimulationEngine(seed: number): GameEngineExtended {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });
}

export function simulateGame(
  engine: GameEngineExtended,
  agent: AIAgent,
  options: SimulateGameOptions = {}
): SimulateGameResult {
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_STEPS;
  const surrenderThreshold =
    options.surrenderThreshold ?? DEFAULT_SURRENDER_THRESHOLD;
  const seed = engine.getState().seed;
  const startedAt = performance.now();
  let steps = 0;

  while (steps < maxSteps) {
    const state = engine.getState();

    if (state.victory || state.phase === Phase.GAME_OVER) {
      break;
    }

    const player = getCurrentPlayer(state);

    if (player.status !== PlayerStatus.Active) {
      engine.dispatch({ type: CommandType.NEXT_TURN });
      steps += 1;
      continue;
    }

    const legalCommands = engine.getLegalCommands();

    if (legalCommands.length === 0) {
      break;
    }

    if (
      state.phase === Phase.WAIT_ROLL &&
      player.money < surrenderThreshold
    ) {
      const surrender = legalCommands.find(
        (command) => command.type === CommandType.SURRENDER
      );

      if (surrender) {
        engine.dispatch(surrender);
        steps += 1;
        continue;
      }
    }

    engine.dispatch(agent.decide(state, legalCommands));
    steps += 1;
  }

  const finalState = engine.getState();

  return {
    seed,
    winnerId: finalState.victory?.winnerId ?? null,
    reason: finalState.victory?.reason ?? null,
    rounds: finalState.turn.round,
    steps,
    durationMs: performance.now() - startedAt,
  };
}

export function simulateGameWithSeed(
  seed: number,
  agent: AIAgent,
  options?: SimulateGameOptions
): SimulateGameResult {
  const engine = createSimulationEngine(seed);

  return simulateGame(engine, agent, options);
}
