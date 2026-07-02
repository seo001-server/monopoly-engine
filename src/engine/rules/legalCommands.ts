import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";

import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

import { getCurrentPlayer } from "./helpers";
import { canBuy } from "./land";
import { canPayJailFine } from "./jail";
import { getFlyTargets, canFlyToAirport } from "./airport";
import {
  canBuildHouse,
  canBuildHotel,
  canSellHouse,
  canMortgage,
  canUnmortgage,
  canSellProperty,
} from "./property";
import { isGameOver } from "./victory";

function getPropertyManagementCommands(
  state: GameState,
  playerId: PlayerId
): Command[] {
  const player = state.players.find((entry) => entry.id === playerId);

  if (!player) {
    return [];
  }

  const commands: Command[] = [];

  for (const tileId of player.ownedTileIds) {
    if (
      canBuildHotel(state, playerId, tileId) ||
      canBuildHouse(state, playerId, tileId)
    ) {
      commands.push({
        type: CommandType.BUILD_HOUSE,
        playerId,
        tileId,
      });
    }

    if (canSellHouse(state, playerId, tileId)) {
      commands.push({
        type: CommandType.SELL_HOUSE,
        playerId,
        tileId,
      });
    }

    if (
      canMortgage(state, playerId, tileId) ||
      canUnmortgage(state, playerId, tileId)
    ) {
      commands.push({
        type: CommandType.MORTGAGE,
        playerId,
        tileId,
      });
    }

    if (canSellProperty(state, playerId, tileId)) {
      commands.push({
        type: CommandType.SELL_PROPERTY,
        playerId,
        tileId,
      });
    }
  }

  return commands;
}

export function getLegalCommands(state: GameState): Command[] {
  if (isGameOver(state)) {
    return [];
  }

  const player = getCurrentPlayer(state);

  if (player.status !== PlayerStatus.Active) {
    return [{ type: CommandType.NEXT_TURN }];
  }

  switch (state.phase) {
    case Phase.WAIT_ROLL: {
      const commands: Command[] = [{ type: CommandType.ROLL_DICE }];

      if (canPayJailFine(state)) {
        commands.push({
          type: CommandType.PAY_JAIL_FINE,
          playerId: player.id,
        });
      }

      commands.push(...getPropertyManagementCommands(state, player.id));
      commands.push({ type: CommandType.SURRENDER, playerId: player.id });

      return commands;
    }

    case Phase.BUY_DECISION: {
      const tileId = player.position;
      const commands: Command[] = [];

      if (canBuy(state, player.id, tileId)) {
        commands.push({
          type: CommandType.BUY_LAND,
          playerId: player.id,
          tileId,
        });
      }

      commands.push({
        type: CommandType.DECLINE_BUY,
        playerId: player.id,
        tileId,
      });

      return commands;
    }

    case Phase.PAY_RENT:
      return [
        {
          type: CommandType.PAY_RENT,
          playerId: player.id,
          tileId: player.position,
        },
      ];

    case Phase.CARD_DRAW:
      return [
        {
          type: CommandType.RESOLVE_CARD,
          playerId: player.id,
          tileId: player.position,
        },
      ];

    case Phase.END_TURN: {
      const commands: Command[] = [{ type: CommandType.NEXT_TURN }];

      commands.push(...getPropertyManagementCommands(state, player.id));
      commands.push({ type: CommandType.SURRENDER, playerId: player.id });

      return commands;
    }

    case Phase.AIRPORT_SELECT: {
      const fromTileId = player.position;
      const commands: Command[] = [];

      for (const target of getFlyTargets(state, fromTileId)) {
        if (canFlyToAirport(state, player.id, fromTileId, target.id)) {
          commands.push({
            type: CommandType.FLY_TO_AIRPORT,
            playerId: player.id,
            fromTileId,
            toTileId: target.id,
          });
        }
      }

      commands.push({
        type: CommandType.SKIP_AIRPORT_FLY,
        playerId: player.id,
        tileId: fromTileId,
      });

      return commands;
    }

    case Phase.MOVING:
    case Phase.LAND_EVENT:
    case Phase.AUCTION:
    default:
      return [];
  }
}
