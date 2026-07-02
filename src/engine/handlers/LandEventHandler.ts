import { LandEventKind, Phase } from "@/engine/domain/Phase";
import { LogType } from "@/engine/domain/GameLog";
import { PlayerStatus } from "@/engine/domain/Player";

import type { GameState } from "@/engine/domain/GameState";
import type { LandEventCommand } from "@/engine/commands";
import { CommandType } from "@/engine/commands";

import type { GameContext } from "@/engine/GameContext";

import type { Dispatcher } from "@/engine/bus";
import type { CommandHandler } from "@/engine/bus";

import { calcRent, payTax } from "@/engine/rules/economy";
import { resolveActionPhase } from "@/engine/rules/doubles";
import { sendToJail } from "@/engine/rules/jail";
import { appendLog } from "@/engine/rules/log";
import { classifyLandEvent, getTile } from "@/engine/rules/land";
import { getFlyTargets } from "@/engine/rules/airport";
import { isGameOver } from "@/engine/rules/victory";

export class LandEventHandler
  implements CommandHandler<LandEventCommand>
{
  execute(
    state: GameState,
    command: LandEventCommand,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState {
    if (isGameOver(state)) {
      return state;
    }

    const tile = getTile(state, command.tileId);
    const eventKind = classifyLandEvent(
      state,
      command.playerId,
      command.tileId
    );

    if (eventKind === LandEventKind.Buy) {
      return appendLog(
        {
          ...state,
          phase: Phase.BUY_DECISION,
        },
        context,
        LogType.PROPERTY_LISTED,
        `${tile.name} is for sale at $${tile.property!.price}`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          price: tile.property!.price,
        }
      );
    }

    if (eventKind === LandEventKind.Rent) {
      const owner = state.players.find(
        (player) => player.id === tile.property!.ownerId
      );
      const rent = calcRent(state, tile, state.dice?.total);

      return appendLog(
        {
          ...state,
          phase: Phase.PAY_RENT,
        },
        context,
        LogType.RENT_DUE,
        `${tile.name} is owned by ${owner?.name ?? "unknown"}, rent $${rent}`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          ownerId: tile.property!.ownerId,
          rent,
        }
      );
    }

    if (eventKind === LandEventKind.Tax) {
      const amount = tile.taxAmount ?? 0;
      const taxedState = payTax(
        state,
        command.playerId,
        amount
      );
      const player = taxedState.players.find(
        (entry) => entry.id === command.playerId
      );

      let nextState = appendLog(
        {
          ...taxedState,
          phase: isGameOver(taxedState)
            ? Phase.GAME_OVER
            : resolveActionPhase(taxedState),
        },
        context,
        LogType.TAX_PAID,
        `Player ${command.playerId} paid tax $${amount} on ${tile.name}`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          amount,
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

    if (eventKind === LandEventKind.GoToJail) {
      const jailedState = sendToJail(
        state,
        command.playerId
      );

      return appendLog(
        {
          ...jailedState,
          phase: Phase.END_TURN,
        },
        context,
        LogType.JAIL_ENTERED,
        `Player ${command.playerId} landed on Go To Jail`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
        }
      );
    }

    if (eventKind === LandEventKind.Airport) {
      const targets = getFlyTargets(state, command.tileId);

      if (targets.length === 0) {
        return appendLog(
          {
            ...state,
            phase: resolveActionPhase(state),
          },
          context,
          LogType.LAND_IDLE,
          `Landed on ${tile.name}, no other airports available`,
          {
            playerId: command.playerId,
            tileId: command.tileId,
          }
        );
      }

      return appendLog(
        {
          ...state,
          phase: Phase.AIRPORT_SELECT,
        },
        context,
        LogType.AIRPORT_PROMPT,
        `Landed on ${tile.name}, choose a destination airport`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          targetCount: targets.length,
        }
      );
    }

    if (eventKind === LandEventKind.Card) {
      dispatch({
        type: CommandType.RESOLVE_CARD,
        playerId: command.playerId,
        tileId: command.tileId,
      });

      return appendLog(
        {
          ...state,
          phase: Phase.CARD_DRAW,
        },
        context,
        LogType.LAND_IDLE,
        `Landed on ${tile.name}, drawing card`,
        {
          playerId: command.playerId,
          tileId: command.tileId,
          tileType: tile.type,
        }
      );
    }

    return appendLog(
      {
        ...state,
        phase: resolveActionPhase(state),
      },
      context,
      LogType.LAND_IDLE,
      `Landed on ${tile.name}, no action required`,
      {
        playerId: command.playerId,
        tileId: command.tileId,
      }
    );
  }
}
