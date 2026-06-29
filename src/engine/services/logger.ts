import type { GameState } from "../../models/GameState";

export function addLog(
  state: GameState,
  message: string
): GameState {

  return {

    ...state,

    logs: [
      ...state.logs,
      message
    ]

  };

}