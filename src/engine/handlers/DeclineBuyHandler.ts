import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { DeclineBuyCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { resolveActionPhase } from "@/engine/rules/doubles";

export class DeclineBuyHandler
  implements CommandHandler<DeclineBuyCommand>
{
  execute(
    state: GameState,
    command: DeclineBuyCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    const tile = getTile(state, command.tileId);

    return appendLog(
      {
        ...state,
        phase: resolveActionPhase(state),
      },
      context,
      LogType.PROPERTY_DECLINED,
      `Player ${command.playerId} declined to buy ${tile.name}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
      }
    );
  }
}
