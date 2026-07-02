import { useEffect, useState } from "react";

import type { GameEngine } from "@/engine/GameEngine";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { GameState } from "@/engine/domain/GameState";

export function useGameState(
  engine: GameEngine | GameEngineExtended
): GameState {
  const [state, setState] = useState(engine.getState());

  useEffect(() => engine.subscribe(setState), [engine]);

  return state;
}
