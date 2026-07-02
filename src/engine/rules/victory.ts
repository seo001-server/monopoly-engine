import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { VictoryReason } from "@/engine/domain/Victory";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

export function getActivePlayers(state: GameState) {
  return state.players.filter(
    (player) => player.status === PlayerStatus.Active
  );
}

export function declareBankrupt(
  state: GameState,
  playerId: PlayerId
): GameState {
  const tiles = state.board.tiles.map((tile) => {
    if (
      !tile.property ||
      tile.property.ownerId !== playerId
    ) {
      return tile;
    }

    return {
      ...tile,
      property: {
        ...tile.property,
        ownerId: null,
        level: 0 as const,
        mortgaged: false,
      },
    };
  });

  const players = state.players.map((player) => {
    if (player.id !== playerId) {
      return player;
    }

    return {
      ...player,
      money: 0,
      ownedTileIds: [],
      status: PlayerStatus.Bankrupt,
    };
  });

  return {
    ...state,
    board: {
      ...state.board,
      tiles,
    },
    players,
  };
}

export function checkBankruptcy(
  state: GameState,
  playerId: PlayerId
): GameState {
  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  if (
    !player ||
    player.status !== PlayerStatus.Active ||
    player.money >= 0
  ) {
    return state;
  }

  return declareBankrupt(state, playerId);
}

export function buildRankings(
  state: GameState
): readonly PlayerId[] {
  return [...state.players]
    .sort((left, right) => {
      if (left.status === PlayerStatus.Active) {
        return -1;
      }

      if (right.status === PlayerStatus.Active) {
        return 1;
      }

      return right.money - left.money;
    })
    .map((player) => player.id);
}

export function checkVictory(state: GameState): GameState {
  if (state.victory) {
    return state;
  }

  const activePlayers = getActivePlayers(state);

  if (activePlayers.length !== 1) {
    return state;
  }

  const winner = activePlayers[0];

  return {
    ...state,
    phase: Phase.GAME_OVER,
    victory: {
      reason: VictoryReason.LastStanding,
      winnerId: winner.id,
      rankings: buildRankings(state),
    },
    players: state.players.map((player) => {
      if (player.id !== winner.id) {
        return player;
      }

      return {
        ...player,
        status: PlayerStatus.Winner,
      };
    }),
  };
}

export function applyEconomyOutcome(
  state: GameState,
  playerId: PlayerId
): GameState {
  return checkVictory(checkBankruptcy(state, playerId));
}

export function isGameOver(state: GameState): boolean {
  return state.phase === Phase.GAME_OVER || state.victory !== null;
}
