import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";

export { getCurrentPlayer } from "../createGameState";

export function findPlayer(
  state: GameState,
  playerId: number
): Player | undefined {
  return state.players.find((player) => player.id === playerId);
}
