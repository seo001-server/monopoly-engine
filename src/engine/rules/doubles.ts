import type { GameState } from "@/engine/domain/GameState";

import { getCurrentPlayer } from "@/engine/createGameState";
import { isGameOver } from "./victory";
import { Phase } from "@/engine/domain/Phase";
import { isInJail } from "./jail";

export function shouldExtraRoll(state: GameState): boolean {
  if (!state.dice?.isDouble) {
    return false;
  }

  if (state.turn.consecutiveDoubles >= 3) {
    return false;
  }

  const player = getCurrentPlayer(state);

  if (isInJail(state, player.id)) {
    return false;
  }

  return true;
}

export function resolveActionPhase(state: GameState): Phase {
  if (isGameOver(state)) {
    return Phase.GAME_OVER;
  }

  if (shouldExtraRoll(state)) {
    return Phase.WAIT_ROLL;
  }

  return Phase.END_TURN;
}

export function registerDoubleRoll(
  state: GameState,
  _playerId: number
): GameState {
  if (!state.dice?.isDouble) {
    return {
      ...state,
      turn: {
        ...state.turn,
        consecutiveDoubles: 0,
      },
    };
  }

  const consecutiveDoubles = state.turn.consecutiveDoubles + 1;

  return {
    ...state,
    turn: {
      ...state.turn,
      consecutiveDoubles,
    },
  };
}

export function isThirdDouble(state: GameState): boolean {
  return (
    state.dice?.isDouble === true &&
    state.turn.consecutiveDoubles >= 3
  );
}
