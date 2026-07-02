import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { SellPropertyCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";
import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { sellProperty } from "@/engine/rules/property";
import { isGameOver } from "@/engine/rules/victory";
import { gameConfig } from "@/data/config";

export class SellPropertyHandler
  implements CommandHandler<SellPropertyCommand>
{
  execute(
    state: GameState,
    command: SellPropertyCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const salePrice = Math.floor(
      tile.property!.price * gameConfig.mortgageRate
    );

    const soldState = sellProperty(
      state,
      command.playerId,
      command.tileId
    );

    return appendLog(
      soldState,
      context,
      LogType.PROPERTY_SOLD,
      `Player ${command.playerId} sold ${tile.name} back to bank for $${salePrice}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        salePrice,
      }
    );
  }
}
