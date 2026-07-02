import { gameConfig } from "@/data/config";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { PassStartCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { paySalary } from "@/engine/rules/economy";
import { appendLog } from "@/engine/rules/log";
import { isGameOver } from "@/engine/rules/victory";

export class PassStartHandler
  implements CommandHandler<PassStartCommand>
{
  execute(
    state: GameState,
    command: PassStartCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const amount =
      gameConfig.passStartSalary * command.times;
    const paidState = paySalary(
      state,
      command.playerId,
      amount
    );

    return appendLog(
      paidState,
      context,
      LogType.PASS_START_SALARY,
      `Player ${command.playerId} passed Start and collected $${amount}`,
      {
        playerId: command.playerId,
        times: command.times,
        amount,
      }
    );
  }
}
