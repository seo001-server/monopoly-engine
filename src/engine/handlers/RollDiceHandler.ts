import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";

import type { GameState } from "@/engine/domain/GameState";
import type { RollDiceCommand } from "@/engine/commands";
import { CommandType } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { getCurrentPlayer } from "@/engine/rules/helpers";
import { rollDice } from "@/engine/rules/dice";
import {
  isThirdDouble,
  registerDoubleRoll,
} from "@/engine/rules/doubles";
import {
  handleFailedJailRoll,
  hasJailFreeCard,
  isInJail,
  releaseFromJail,
  sendToJail,
  useJailFreeCard as consumeJailFreeCard,
} from "@/engine/rules/jail";
import { appendLog } from "@/engine/rules/log";
import { isGameOver } from "@/engine/rules/victory";

export class RollDiceHandler
  implements CommandHandler<RollDiceCommand>
{
  execute(
    state: GameState,
    _command: RollDiceCommand,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const player = getCurrentPlayer(state);

    let currentState = state;

    if (isInJail(currentState, player.id)) {
      if (hasJailFreeCard(currentState, player.id)) {
        currentState = appendLog(
          consumeJailFreeCard(currentState, player.id),
          context,
          LogType.JAIL_FINE_PAID,
          `Player ${player.id} used a Get Out of Jail Free card`,
          { playerId: player.id, usedJailFreeCard: true }
        );
      }
    }

    if (isInJail(currentState, player.id)) {
      const rolledState = rollDice(currentState, context);
      const dice = rolledState.dice;

      if (!dice) {
        throw new Error("Dice roll did not produce a result");
      }

      if (dice.isDouble) {
        const released = releaseFromJail(
          rolledState,
          player.id
        );

        dispatch({
          type: CommandType.MOVE_PLAYER,
          playerId: player.id,
          steps: dice.total,
        });

        return appendLog(
          {
            ...released,
            phase: Phase.MOVING,
          },
          context,
          LogType.DICE_ROLLED,
          `Jail double! Rolled ${dice.lastRoll[0]} + ${dice.lastRoll[1]} = ${dice.total}`,
          {
            playerId: player.id,
            roll: dice.lastRoll,
            total: dice.total,
            isDouble: dice.isDouble,
            fromJail: true,
          }
        );
      }

      const failedState = handleFailedJailRoll(
        rolledState,
        player.id
      );

      return appendLog(
        {
          ...failedState,
          phase: Phase.END_TURN,
        },
        context,
        LogType.DICE_ROLLED,
        `Jail roll failed: ${dice.lastRoll[0]} + ${dice.lastRoll[1]} = ${dice.total}`,
        {
          playerId: player.id,
          roll: dice.lastRoll,
          total: dice.total,
          isDouble: dice.isDouble,
          fromJail: true,
        }
      );
    }

    const rolledState = rollDice(currentState, context);
    const dice = rolledState.dice;

    if (!dice) {
      throw new Error("Dice roll did not produce a result");
    }

    let nextState = registerDoubleRoll(
      rolledState,
      player.id
    );

    if (isThirdDouble(nextState)) {
      nextState = sendToJail(nextState, player.id);

      return appendLog(
        {
          ...nextState,
          phase: Phase.END_TURN,
        },
        context,
        LogType.JAIL_ENTERED,
        `Third double! Player ${player.id} sent to jail`,
        {
          playerId: player.id,
          roll: dice.lastRoll,
          total: dice.total,
          isDouble: dice.isDouble,
          consecutiveDoubles:
            nextState.turn.consecutiveDoubles,
        }
      );
    }

    dispatch({
      type: CommandType.MOVE_PLAYER,
      playerId: player.id,
      steps: dice.total,
    });

    return appendLog(
      {
        ...nextState,
        phase: Phase.MOVING,
      },
      context,
      LogType.DICE_ROLLED,
      `Rolled ${dice.lastRoll[0]} + ${dice.lastRoll[1]} = ${dice.total}`,
      {
        playerId: player.id,
        roll: dice.lastRoll,
        total: dice.total,
        isDouble: dice.isDouble,
      }
    );
  }
}
