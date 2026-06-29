import type { GameState } from "../../models/GameState";
import type { Player } from "../../models/Player";

export function getCurrentPlayer(
  state: GameState
): Player {

  return state.players[state.currentPlayerIndex];

}