import { gameConfig } from "@/data/config";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

import { getCurrentPlayer } from "@/engine/createGameState";
import { payTax } from "./economy";

export function isInJail(
  state: GameState,
  playerId: PlayerId
): boolean {
  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  return (player?.jailTurns ?? 0) > 0;
}

export function sendToJail(
  state: GameState,
  playerId: PlayerId
): GameState {
  return {
    ...state,
    turn: {
      ...state.turn,
      consecutiveDoubles: 0,
    },
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        position: gameConfig.jailPosition,
        jailTurns: gameConfig.maxJailTurns,
      };
    }),
  };
}

export function releaseFromJail(
  state: GameState,
  playerId: PlayerId
): GameState {
  return {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        jailTurns: 0,
      };
    }),
  };
}

export function handleFailedJailRoll(
  state: GameState,
  playerId: PlayerId
): GameState {
  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  if (!player || player.jailTurns <= 0) {
    return state;
  }

  const remaining = player.jailTurns - 1;

  if (remaining > 0) {
    return {
      ...state,
      players: state.players.map((entry) => {
        if (entry.id !== playerId) {
          return entry;
        }

        return {
          ...entry,
          jailTurns: remaining,
        };
      }),
    };
  }

  return payJailFine(state, playerId);
}

export function payJailFine(
  state: GameState,
  playerId: PlayerId
): GameState {
  const released = releaseFromJail(
    payTax(state, playerId, gameConfig.jailFine),
    playerId
  );

  return released;
}

export function canPayJailFine(state: GameState): boolean {
  const player = getCurrentPlayer(state);

  return (
    player.jailTurns > 0 &&
    player.money >= gameConfig.jailFine
  );
}

export function hasJailFreeCard(
  state: GameState,
  playerId: PlayerId
): boolean {
  const player = state.players.find((p) => p.id === playerId);
  return (player?.jailFreeCards ?? 0) > 0;
}

export function useJailFreeCard(
  state: GameState,
  playerId: PlayerId
): GameState {
  const released = releaseFromJail(state, playerId);

  return {
    ...released,
    players: released.players.map((player) => {
      if (player.id !== playerId) return player;

      return {
        ...player,
        jailFreeCards: Math.max(0, player.jailFreeCards - 1),
      };
    }),
  };
}
