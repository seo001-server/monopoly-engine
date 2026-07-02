import type { GameContext } from "@/engine/GameContext";

import type { GameState } from "@/engine/domain/GameState";
import type { LogType } from "@/engine/domain/GameLog";

export function appendLog(
  state: GameState,
  context: GameContext,
  type: LogType,
  message: string,
  payload: Record<string, unknown> = {}
): GameState {
  return {
    ...state,
    logs: [
      ...state.logs,
      {
        version: state.version + 1,
        timestamp: context.clock.now(),
        type,
        payload: {
          ...payload,
          message,
        },
      },
    ],
  };
}
