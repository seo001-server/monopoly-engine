import { useMemo } from "react";

import { createGameEngine } from "@/engine/createGameEngine";
import type { GameConfig } from "@/engine/createGameState";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";

export interface UseGameEngineOptions extends GameConfig {}

export function useGameEngine(
  options: UseGameEngineOptions = {}
): GameEngineExtended {
  const {
    seed,
    gameId,
    logger,
    clock,
    characterByPlayerId,
    initialState,
    invalidCommandMode,
  } = options;

  return useMemo(
    () =>
      createGameEngine({
        seed,
        gameId,
        logger,
        clock,
        characterByPlayerId,
        initialState,
        invalidCommandMode: invalidCommandMode ?? "warn",
      }),
    [
      seed,
      gameId,
      logger,
      clock,
      characterByPlayerId,
      initialState,
      invalidCommandMode,
    ]
  );
}
