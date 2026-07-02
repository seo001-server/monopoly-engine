import { GameEngineImpl } from "./GameEngineImpl";

import type { GameConfig } from "./createGameState";
import type { GameState } from "@/engine/domain/GameState";
import type { GameEngineExtended } from "./GameEngineExtended";

export function createGameEngine(
  config: GameConfig = {}
): GameEngineExtended {
  return new GameEngineImpl(config);
}

export function createGameEngineFromState(
  state: GameState,
  config: Omit<GameConfig, "initialState" | "seed"> = {}
): GameEngineExtended {
  return new GameEngineImpl({
    ...config,
    initialState: state,
  });
}
