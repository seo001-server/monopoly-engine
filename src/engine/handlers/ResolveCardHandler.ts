import { Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";
import { PlayerStatus } from "@/engine/domain/Player";

import type { GameState } from "@/engine/domain/GameState";
import type { ResolveCardCommand } from "@/engine/commands";
import { CommandType } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import {
  applyCardEffectState,
  drawCard,
  getCardPoolTypeForTile,
  getMoveStepsFromEffect,
  needsJailDispatch,
  needsMovementDispatch,
} from "@/engine/rules/card";
import { resolveActionPhase } from "@/engine/rules/doubles";
import { sendToJail } from "@/engine/rules/jail";
import { appendLog } from "@/engine/rules/log";
import { getTile } from "@/engine/rules/land";
import { isGameOver } from "@/engine/rules/victory";

export class ResolveCardHandler
  implements CommandHandler<ResolveCardCommand>
{
  execute(
    state: GameState,
    command: ResolveCardCommand,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const poolType = getCardPoolTypeForTile(tile.type);
    const { state: drawnState, card } = drawCard(
      state,
      poolType
    );

    let nextState = applyCardEffectState(
      drawnState,
      command.playerId,
      card.effect
    );

    if (needsJailDispatch(card.effect)) {
      nextState = sendToJail(nextState, command.playerId);

      return appendLog(
        {
          ...nextState,
          phase: Phase.END_TURN,
        },
        context,
        LogType.JAIL_ENTERED,
        `${card.title}: Player ${command.playerId} sent to jail`,
        {
          playerId: command.playerId,
          cardId: card.id,
          cardTitle: card.title,
        }
      );
    }

    if (needsMovementDispatch(card.effect)) {
      const steps = getMoveStepsFromEffect(
        card.effect,
        nextState,
        command.playerId
      );

      dispatch({
        type: CommandType.MOVE_PLAYER,
        playerId: command.playerId,
        steps,
      });

      return appendLog(
        {
          ...nextState,
          phase: Phase.MOVING,
        },
        context,
        LogType.CARD_DRAWN,
        `${card.title}: ${card.description}`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          cardId: card.id,
          cardTitle: card.title,
          steps,
        }
      );
    }

    let loggedState = appendLog(
      {
        ...nextState,
        phase: resolveActionPhase(nextState),
      },
      context,
      LogType.CARD_DRAWN,
      `${card.title}: ${card.description}`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
        cardId: card.id,
        cardTitle: card.title,
      }
    );

    const updatedPlayer = nextState.players.find(
      (entry) => entry.id === command.playerId
    );

    if (updatedPlayer?.status === PlayerStatus.Bankrupt) {
      loggedState = appendLog(
        loggedState,
        context,
        LogType.PLAYER_BANKRUPT,
        `Player ${command.playerId} went bankrupt`,
        { playerId: command.playerId }
      );
    }

    if (loggedState.victory) {
      loggedState = appendLog(
        loggedState,
        context,
        LogType.GAME_WON,
        `Player ${loggedState.victory.winnerId} wins the game`,
        {
          winnerId: loggedState.victory.winnerId,
          reason: loggedState.victory.reason,
        }
      );
    }

    return loggedState;
  }
}
