import type { GameState } from "../../models/GameState";

export function nextPlayer(state: GameState): GameState {
  const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;

  const nextRound =
    nextIndex === 0
      ? state.round + 1
      : state.round;

  return {
    ...state,
    currentPlayerIndex: nextIndex,
    round: nextRound,
  };
}