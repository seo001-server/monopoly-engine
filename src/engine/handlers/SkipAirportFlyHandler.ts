import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { SkipAirportFlyCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { CommandHandler } from "@/engine/bus";

import { resolveActionPhase } from "@/engine/rules/doubles";
import { getTile } from "@/engine/rules/land";
import { appendLog } from "@/engine/rules/log";

export class SkipAirportFlyHandler
  implements CommandHandler<SkipAirportFlyCommand>
{
  execute(
    state: GameState,
    command: SkipAirportFlyCommand,
    context: GameContext
  ): GameState {
    if (state.phase !== Phase.AIRPORT_SELECT) {
      throw new Error(
        `SKIP_AIRPORT_FLY only allowed in AIRPORT_SELECT`
      );
    }

    const tile = getTile(state, command.tileId);

    return appendLog(
      {
        ...state,
        phase: resolveActionPhase(state),
      },
      context,
      LogType.AIRPORT_SKIPPED,
      `Player ${command.playerId} stayed at ${tile.name}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        message: `留在${tile.name}`,
      }
    );
  }
}
