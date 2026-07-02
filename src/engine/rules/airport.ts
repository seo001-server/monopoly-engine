import { gameConfig } from "@/data/config";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";
import type { Tile, TileId } from "@/engine/domain/Tile";

import { getTile } from "@/engine/rules/land";
import { applyEconomyOutcome } from "@/engine/rules/victory";

import { TileType } from "@/constants/TileType";

export function getAirportTiles(state: GameState): readonly Tile[] {
  return state.board.tiles.filter(
    (tile) => tile.type === TileType.Airport
  );
}

export function getFlyTargets(
  state: GameState,
  fromTileId: TileId
): readonly Tile[] {
  return getAirportTiles(state).filter(
    (tile) => tile.id !== fromTileId
  );
}

export function getAirportFlyFee(): number {
  return gameConfig.airportFlyFee;
}

export function canAffordAirportFly(
  state: GameState,
  playerId: PlayerId
): boolean {
  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  return (player?.money ?? 0) >= gameConfig.airportFlyFee;
}

export function canFlyToAirport(
  state: GameState,
  playerId: PlayerId,
  fromTileId: TileId,
  toTileId: TileId
): boolean {
  if (fromTileId === toTileId) {
    return false;
  }

  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  if (!player || player.position !== fromTileId) {
    return false;
  }

  if (player.money < gameConfig.airportFlyFee) {
    return false;
  }

  const target = getTile(state, toTileId);

  return target.type === TileType.Airport;
}

export function flyToAirport(
  state: GameState,
  playerId: PlayerId,
  toTileId: TileId
): GameState {
  const fee = gameConfig.airportFlyFee;

  const moved: GameState = {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        position: toTileId,
        money: player.money - fee,
      };
    }),
    bank: {
      ...state.bank,
      cash: state.bank.cash + fee,
    },
  };

  return applyEconomyOutcome(moved, playerId);
}
