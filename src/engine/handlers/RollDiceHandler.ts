import type { GameState } from "@/engine/domain/GameState";
import type { RollDiceCommand } from "@/engine/commands";
import { CommandType } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";

import type { CommandHandler } from "@/engine/bus";

import { rollDice } from "@/engine/rules/dice";

export class RollDiceHandler
  implements CommandHandler<RollDiceCommand>
{
  execute(
    state: GameState,
    command: RollDiceCommand,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState {

    const nextState = rollDice(state, context);

    dispatch({
      type: CommandType.MOVE_PLAYER,
      playerId: nextState.currentPlayer,
      steps: nextState.lastDice,
    });

    return nextState;
  }
}