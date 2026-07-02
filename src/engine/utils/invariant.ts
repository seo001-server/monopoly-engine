import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";

import type { GameState } from "@/engine/domain/GameState";

export class InvariantViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvariantViolationError";
  }
}

export function assertInvariants(
  state: GameState,
  previousVersion?: number
): void {
  const isProd =
    typeof import.meta !== "undefined" &&
    import.meta.env?.PROD === true;

  if (isProd) {
    return;
  }

  if (state.board.tiles.length !== state.board.size) {
    throw new InvariantViolationError(
      "board.size must equal tiles.length"
    );
  }

  for (let index = 0; index < state.board.tiles.length; index += 1) {
    if (state.board.tiles[index]?.id !== index) {
      throw new InvariantViolationError(
        `tile id must equal index ${index}`
      );
    }
  }

  for (const player of state.players) {
    for (const tileId of player.ownedTileIds) {
      const tile = state.board.tiles[tileId];

      if (tile?.property?.ownerId !== player.id) {
        throw new InvariantViolationError(
          `player ${player.id} owns tile ${tileId} but board owner mismatch`
        );
      }
    }
  }

  for (const tile of state.board.tiles) {
    const ownerId = tile.property?.ownerId;

    if (ownerId == null) {
      continue;
    }

    const owner = state.players.find(
      (player) => player.id === ownerId
    );

    if (!owner?.ownedTileIds.includes(tile.id)) {
      throw new InvariantViolationError(
        `tile ${tile.id} ownerId ${ownerId} missing from ownedTileIds`
      );
    }
  }

  const currentPlayer = state.players.find(
    (player) => player.id === state.turn.currentPlayerId
  );

  if (
    state.phase !== Phase.GAME_OVER &&
    currentPlayer?.status !== PlayerStatus.Active
  ) {
    throw new InvariantViolationError(
      "current player must be Active while game is running"
    );
  }

  if (state.victory !== null && state.phase !== Phase.GAME_OVER) {
    throw new InvariantViolationError(
      "victory requires GAME_OVER phase"
    );
  }

  if (state.victory === null && state.phase === Phase.GAME_OVER) {
    throw new InvariantViolationError(
      "GAME_OVER phase requires victory state"
    );
  }

  for (const player of state.players) {
    if (!Number.isInteger(player.money)) {
      throw new InvariantViolationError(
        `player ${player.id} money must be integer`
      );
    }
  }

  if (
    previousVersion !== undefined &&
    state.version !== previousVersion + 1
  ) {
    throw new InvariantViolationError(
      `version must increment by 1 (${previousVersion} -> ${state.version})`
    );
  }
}
