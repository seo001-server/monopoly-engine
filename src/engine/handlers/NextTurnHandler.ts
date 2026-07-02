import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { NextTurnCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { appendLog } from "@/engine/rules/log";
import { nextTurn } from "@/engine/rules/turn";

export class NextTurnHandler
  implements CommandHandler<NextTurnCommand>
{
  execute(
    state: GameState,
    _command: NextTurnCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    const nextState = nextTurn(state);

    return appendLog(
      nextState,
      context,
      LogType.TURN_ENDED,
      `Turn ended, next player is ${nextState.turn.currentPlayerId}`,
      {
        round: nextState.turn.round,
        nextPlayerId: nextState.turn.currentPlayerId,
      }
    );
  }
}
