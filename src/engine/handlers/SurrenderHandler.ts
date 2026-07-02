import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { SurrenderCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";
import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import {
  declareBankrupt,
  checkVictory,
  isGameOver,
} from "@/engine/rules/victory";
import { nextTurn } from "@/engine/rules/turn";

export class SurrenderHandler
  implements CommandHandler<SurrenderCommand>
{
  execute(
    state: GameState,
    command: SurrenderCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const bankruptState = declareBankrupt(state, command.playerId);
    const afterVictory = checkVictory(bankruptState);

    const logged = appendLog(
      afterVictory,
      context,
      LogType.PLAYER_SURRENDERED,
      `Player ${command.playerId} surrendered`,
      { playerId: command.playerId }
    );

    if (logged.victory) {
      return appendLog(
        logged,
        context,
        LogType.GAME_WON,
        `Player ${logged.victory.winnerId} wins the game`,
        {
          winnerId: logged.victory.winnerId,
          reason: logged.victory.reason,
        }
      );
    }

    return nextTurn(logged);
  }
}
