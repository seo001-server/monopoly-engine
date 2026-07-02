import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { PayJailFineCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { gameConfig } from "@/data/config";
import { appendLog } from "@/engine/rules/log";
import {
  canPayJailFine,
  payJailFine,
} from "@/engine/rules/jail";
import { isGameOver } from "@/engine/rules/victory";

export class PayJailFineHandler
  implements CommandHandler<PayJailFineCommand>
{
  execute(
    state: GameState,
    command: PayJailFineCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    if (!canPayJailFine(state)) {
      throw new Error(
        `Player ${command.playerId} cannot pay jail fine`
      );
    }

    const paidState = payJailFine(state, command.playerId);

    return appendLog(
      {
        ...paidState,
        phase: Phase.WAIT_ROLL,
      },
      context,
      LogType.JAIL_FINE_PAID,
      `Player ${command.playerId} paid $${gameConfig.jailFine} jail fine`,
      {
        playerId: command.playerId,
        amount: gameConfig.jailFine,
      }
    );
  }
}
