import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";
import { PlayerStatus } from "@/engine/domain/Player";

import type { GameState } from "@/engine/domain/GameState";
import type { PayRentCommand } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { calcRent, payRent } from "@/engine/rules/economy";
import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { resolveActionPhase } from "@/engine/rules/doubles";
import { isGameOver } from "@/engine/rules/victory";

export class PayRentHandler
  implements CommandHandler<PayRentCommand>
{
  execute(
    state: GameState,
    command: PayRentCommand,
    context: GameContext,
    _dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const rent = calcRent(state, tile, state.dice?.total);
    const ownerId = tile.property!.ownerId!;
    const paidState = payRent(
      state,
      command.playerId,
      command.tileId
    );
    const player = paidState.players.find(
      (entry) => entry.id === command.playerId
    );

    let nextState = appendLog(
      {
        ...paidState,
        phase: isGameOver(paidState)
          ? Phase.GAME_OVER
          : resolveActionPhase(paidState),
      },
      context,
      LogType.RENT_PAID,
      `Player ${command.playerId} paid $${rent} rent to player ${ownerId} for ${tile.name}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        ownerId,
        rent,
      }
    );

    if (player?.status === PlayerStatus.Bankrupt) {
      nextState = appendLog(
        nextState,
        context,
        LogType.PLAYER_BANKRUPT,
        `Player ${command.playerId} went bankrupt`,
        { playerId: command.playerId }
      );
    }

    if (nextState.victory) {
      nextState = appendLog(
        nextState,
        context,
        LogType.GAME_WON,
        `Player ${nextState.victory.winnerId} wins the game`,
        {
          winnerId: nextState.victory.winnerId,
          reason: nextState.victory.reason,
        }
      );
    }

    return nextState;
  }
}
