import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { SellHouseCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { sellHouse } from "@/engine/rules/property";
import { isGameOver } from "@/engine/rules/victory";

export class SellHouseHandler
  implements CommandHandler<SellHouseCommand>
{
  execute(
    state: GameState,
    command: SellHouseCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const levelBefore = tile.property?.level ?? 0;
    const soldState = sellHouse(
      state,
      command.playerId,
      command.tileId
    );
    const levelAfter =
      soldState.board.tiles[command.tileId]?.property
        ?.level ?? 0;

    return appendLog(
      soldState,
      context,
      LogType.HOUSE_SOLD,
      levelBefore === 5
        ? `Player ${command.playerId} sold hotel on ${tile.name} (now level ${levelAfter})`
        : `Player ${command.playerId} sold house on ${tile.name} (level ${levelAfter})`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        levelBefore,
        levelAfter,
      }
    );
  }
}
