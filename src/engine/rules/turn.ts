import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";

import type { GameState } from "@/engine/domain/GameState";

export function nextTurn(state: GameState): GameState {
  if (state.victory) {
    return state;
  }

  const playerCount = state.players.length;
  const currentIndex = state.players.findIndex(
    (player) => player.id === state.turn.currentPlayerId
  );

  let nextIndex = currentIndex;

  for (let step = 0; step < playerCount; step += 1) {
    nextIndex = (nextIndex + 1) % playerCount;

    if (
      state.players[nextIndex]?.status === PlayerStatus.Active
    ) {
      break;
    }
  }

  const nextRound =
    nextIndex <= currentIndex
      ? state.turn.round + 1
      : state.turn.round;

  return {
    ...state,
    phase: Phase.WAIT_ROLL,
    dice: null,
    turn: {
      round: nextRound,
      currentPlayerId: state.players[nextIndex].id,
      consecutiveDoubles: 0,
    },
  };
}
