import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { BuildHouseCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { buildHouse, buildHotel, canBuildHotel } from "@/engine/rules/property";
import { isGameOver } from "@/engine/rules/victory";

export class BuildHouseHandler
  implements CommandHandler<BuildHouseCommand>
{
  execute(
    state: GameState,
    command: BuildHouseCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const isHotel = canBuildHotel(
      state,
      command.playerId,
      command.tileId
    );
    const builtState = isHotel
      ? buildHotel(state, command.playerId, command.tileId)
      : buildHouse(state, command.playerId, command.tileId);
    const level =
      builtState.board.tiles[command.tileId]?.property
        ?.level ?? 0;

    return appendLog(
      builtState,
      context,
      isHotel ? LogType.HOTEL_BUILT : LogType.HOUSE_BUILT,
      isHotel
        ? `Player ${command.playerId} built hotel on ${tile.name}`
        : `Player ${command.playerId} built on ${tile.name} (level ${level})`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        level,
      }
    );
  }
}
