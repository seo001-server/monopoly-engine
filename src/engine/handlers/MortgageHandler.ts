import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { MortgageCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { toggleMortgage } from "@/engine/rules/property";
import { isGameOver } from "@/engine/rules/victory";

export class MortgageHandler
  implements CommandHandler<MortgageCommand>
{
  execute(
    state: GameState,
    command: MortgageCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const wasMortgaged = tile.property?.mortgaged ?? false;
    const nextState = toggleMortgage(
      state,
      command.playerId,
      command.tileId
    );
    const mortgaged =
      nextState.board.tiles[command.tileId]?.property
        ?.mortgaged ?? false;

    return appendLog(
      nextState,
      context,
      LogType.PROPERTY_MORTGAGED,
      mortgaged
        ? `Player ${command.playerId} mortgaged ${tile.name}`
        : `Player ${command.playerId} unmortgaged ${tile.name}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        mortgaged,
        wasMortgaged,
      }
    );
  }
}
