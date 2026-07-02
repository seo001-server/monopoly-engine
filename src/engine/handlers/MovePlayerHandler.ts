import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { MovePlayerCommand } from "@/engine/commands";
import { CommandType } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import {
  getPassedStartCount,
  movePlayer,
} from "@/engine/rules/movement";
import { isGameOver } from "@/engine/rules/victory";

export class MovePlayerHandler
  implements CommandHandler<MovePlayerCommand>
{
  execute(
    state: GameState,
    command: MovePlayerCommand,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const passedCount = getPassedStartCount(
      state,
      command.playerId,
      command.steps
    );

    const movedState = movePlayer(
      state,
      command.playerId,
      command.steps
    );

    const player = movedState.players.find(
      (entry) => entry.id === command.playerId
    );

    if (!player) {
      throw new Error(`Player not found: ${command.playerId}`);
    }

    const tile = movedState.board.tiles[player.position];

    if (passedCount > 0) {
      dispatch({
        type: CommandType.PASS_START,
        playerId: command.playerId,
        times: passedCount,
      });
    }

    dispatch({
      type: CommandType.LAND_EVENT,
      playerId: command.playerId,
      tileId: player.position,
    });

    return appendLog(
      {
        ...movedState,
        phase: Phase.LAND_EVENT,
      },
      context,
      LogType.PLAYER_MOVED,
      `Player ${command.playerId} moved ${command.steps} steps to ${tile.name}`,
      {
        playerId: command.playerId,
        steps: command.steps,
        tileId: player.position,
        passedStartCount: passedCount,
      }
    );
  }
}
