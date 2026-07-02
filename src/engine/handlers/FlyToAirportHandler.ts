import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { FlyToAirportCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { CommandHandler } from "@/engine/bus";

import { resolveActionPhase } from "@/engine/rules/doubles";
import { gameConfig } from "@/data/config";
import {
  canFlyToAirport,
  flyToAirport,
} from "@/engine/rules/airport";
import { getTile } from "@/engine/rules/land";
import { appendLog } from "@/engine/rules/log";

export class FlyToAirportHandler
  implements CommandHandler<FlyToAirportCommand>
{
  execute(
    state: GameState,
    command: FlyToAirportCommand,
    context: GameContext
  ): GameState {
    if (state.phase !== Phase.AIRPORT_SELECT) {
      throw new Error(
        `FLY_TO_AIRPORT only allowed in AIRPORT_SELECT`
      );
    }

    if (
      !canFlyToAirport(
        state,
        command.playerId,
        command.fromTileId,
        command.toTileId
      )
    ) {
      throw new Error(
        `Invalid airport flight to tile ${command.toTileId}`
      );
    }

    const fromTile = getTile(state, command.fromTileId);
    const toTile = getTile(state, command.toTileId);
    const next = flyToAirport(
      state,
      command.playerId,
      command.toTileId
    );

    return appendLog(
      {
        ...next,
        phase: resolveActionPhase(next),
      },
      context,
      LogType.AIRPORT_FLY,
      `Player ${command.playerId} flew from ${fromTile.name} to ${toTile.name} for $${gameConfig.airportFlyFee}`,
      {
        playerId: command.playerId,
        fromTileId: command.fromTileId,
        toTileId: command.toTileId,
        fee: gameConfig.airportFlyFee,
        message: `${fromTile.name} → ${toTile.name}（$${gameConfig.airportFlyFee}）`,
      }
    );
  }
}
