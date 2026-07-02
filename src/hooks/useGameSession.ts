import { useMemo, useState } from "react";

import { createGameEngine } from "@/engine/createGameEngine";
import type { GameConfig } from "@/engine/createGameState";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { SerializedGame } from "@/engine/SerializedGame";

import { useGameState } from "./useGameState";

export interface UseGameSessionOptions extends GameConfig {}

export interface UseGameSessionResult {
  engine: GameEngineExtended;
  gameState: ReturnType<typeof useGameState>;
  resetSession: (config?: UseGameSessionOptions) => void;
  loadSession: (saved: SerializedGame) => void;
}

export function useGameSession(
  options: UseGameSessionOptions = {}
): UseGameSessionResult {
  const [config, setConfig] = useState<UseGameSessionOptions>(options);

  const engine = useMemo(
    () =>
      createGameEngine({
        ...config,
        invalidCommandMode: config.invalidCommandMode ?? "warn",
      }),
    [config]
  );

  const gameState = useGameState(engine);

  function resetSession(nextConfig: UseGameSessionOptions = options) {
    setConfig({ ...nextConfig });
  }

  function loadSession(saved: SerializedGame) {
    setConfig({
      ...options,
      initialState: saved.state,
      seed: saved.state.seed,
      gameId: saved.state.id,
    });
  }

  return {
    engine,
    gameState,
    resetSession,
    loadSession,
  };
}
