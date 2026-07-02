import { TileType } from "@/constants/TileType";
import { LandEventKind } from "@/engine/domain/Phase";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";
import type { Tile, TileId } from "@/engine/domain/Tile";

export function getTile(
  state: GameState,
  tileId: TileId
): Tile {
  const tile = state.board.tiles[tileId];

  if (!tile) {
    throw new Error(`Tile not found: ${tileId}`);
  }

  return tile;
}

export function classifyLandEvent(
  state: GameState,
  playerId: PlayerId,
  tileId: TileId
): LandEventKind {
  const tile = getTile(state, tileId);

  if (
    tile.type === TileType.Chance ||
    tile.type === TileType.Community
  ) {
    return LandEventKind.Card;
  }

  if (tile.type === TileType.Tax) {
    return LandEventKind.Tax;
  }

  if (tile.type === TileType.GoToJail) {
    return LandEventKind.GoToJail;
  }

  if (tile.type === TileType.Airport) {
    return LandEventKind.Airport;
  }

  if (
    tile.type === TileType.Land ||
    tile.type === TileType.Station ||
    tile.type === TileType.Utility
  ) {
    if (!tile.property) {
      return LandEventKind.None;
    }

    const { ownerId, mortgaged } = tile.property;

    if (ownerId === null) {
      return LandEventKind.Buy;
    }

    if (ownerId === playerId || mortgaged) {
      return LandEventKind.None;
    }

    return LandEventKind.Rent;
  }

  return LandEventKind.None;
}

export function canBuy(
  state: GameState,
  playerId: PlayerId,
  tileId: TileId
): boolean {
  const tile = getTile(state, tileId);
  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  if (
    !player ||
    !tile.property ||
    (tile.type !== TileType.Land &&
      tile.type !== TileType.Station &&
      tile.type !== TileType.Utility)
  ) {
    return false;
  }

  return (
    tile.property.ownerId === null &&
    player.money >= tile.property.price
  );
}

export function assignOwner(
  state: GameState,
  playerId: PlayerId,
  tileId: TileId
): GameState {
  const tiles = state.board.tiles.map((tile) => {
    if (tile.id !== tileId || !tile.property) {
      return tile;
    }

    return {
      ...tile,
      property: {
        ...tile.property,
        ownerId: playerId,
      },
    };
  });

  const players = state.players.map((player) => {
    if (player.id !== playerId) {
      return player;
    }

    return {
      ...player,
      ownedTileIds: [...player.ownedTileIds, tileId],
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
