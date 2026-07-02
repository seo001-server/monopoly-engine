import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

export interface MoveResult {
  readonly position: number;
  readonly passedStartCount: number;
}

export function calcMove(
  from: number,
  steps: number,
  boardSize: number
): MoveResult {
  const raw = from + steps;
  const destination = ((raw % boardSize) + boardSize) % boardSize;
  const passedStartCount =
    steps >= 0 ? Math.floor(raw / boardSize) : 0;

  return {
    position: destination,
    passedStartCount,
  };
}

export function movePlayer(
  state: GameState,
  playerId: PlayerId,
  steps: number
): GameState {
  const players = state.players.map((player) => {
    if (player.id !== playerId) {
      return player;
    }

    const move = calcMove(
      player.position,
      steps,
      state.board.size
    );

    return {
      ...player,
      position: move.position,
    };
  });

  return {
    ...state,
    players,
  };
}

export function getPassedStartCount(
  state: GameState,
  playerId: PlayerId,
  steps: number
): number {
  const player = state.players.find((entry) => entry.id === playerId);

  if (!player) {
    return 0;
  }

  return calcMove(
    player.position,
    steps,
    state.board.size
  ).passedStartCount;
}
