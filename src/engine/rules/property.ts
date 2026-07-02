import { gameConfig } from "@/data/config";
import { TileType } from "@/constants/TileType";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";
import type { PropertyLevel, Tile } from "@/engine/domain/Tile";

import { getTile } from "./land";
import { applyEconomyOutcome } from "./victory";

function getGroupLandTiles(
  state: GameState,
  playerId: PlayerId,
  group: string
): Tile[] {
  return state.board.tiles.filter(
    (tile) =>
      tile.group === group &&
      tile.type === TileType.Land &&
      tile.property?.ownerId === playerId
  );
}

function minGroupLevel(
  state: GameState,
  playerId: PlayerId,
  group: string
): number {
  const tiles = getGroupLandTiles(state, playerId, group);

  if (tiles.length === 0) {
    return 0;
  }

  return Math.min(
    ...tiles.map((tile) => tile.property!.level)
  );
}

function maxGroupLevel(
  state: GameState,
  playerId: PlayerId,
  group: string
): number {
  const tiles = getGroupLandTiles(state, playerId, group);

  if (tiles.length === 0) {
    return 0;
  }

  return Math.max(
    ...tiles.map((tile) => tile.property!.level)
  );
}

function groupHasBuildings(
  state: GameState,
  playerId: PlayerId,
  group: string
): boolean {
  return getGroupLandTiles(state, playerId, group).some(
    (tile) => (tile.property?.level ?? 0) > 0
  );
}

function isBuildableLandTile(
  tile: Tile,
  playerId: PlayerId
): boolean {
  return (
    !!tile.property &&
    tile.property.ownerId === playerId &&
    !tile.property.mortgaged &&
    tile.type === TileType.Land &&
    !!tile.group
  );
}

function updateTileLevel(
  state: GameState,
  tileId: number,
  level: PropertyLevel
): GameState {
  const tiles = state.board.tiles.map((tile) => {
    if (tile.id !== tileId || !tile.property) {
      return tile;
    }

    return {
      ...tile,
      property: {
        ...tile.property,
        level,
      },
    };
  });

  return {
    ...state,
    board: {
      ...state.board,
      tiles,
    },
  };
}

function creditPlayer(
  state: GameState,
  playerId: PlayerId,
  amount: number
): GameState {
  return {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        money: player.money + amount,
      };
    }),
  };
}

function debitPlayer(
  state: GameState,
  playerId: PlayerId,
  amount: number
): GameState {
  return creditPlayer(state, playerId, -amount);
}

export function hasMonopoly(
  state: GameState,
  playerId: PlayerId,
  group: string
): boolean {
  const groupTiles = state.board.tiles.filter(
    (tile) =>
      tile.group === group &&
      tile.property &&
      (tile.type === TileType.Land ||
        tile.type === TileType.Station ||
        tile.type === TileType.Utility)
  );

  if (groupTiles.length === 0) {
    return false;
  }

  return groupTiles.every(
    (tile) => tile.property?.ownerId === playerId
  );
}

export function countOwnedStations(
  state: GameState,
  playerId: PlayerId
): number {
  return state.board.tiles.filter(
    (tile) =>
      tile.type === TileType.Station &&
      tile.property?.ownerId === playerId
  ).length;
}

export function countOwnedUtilities(
  state: GameState,
  playerId: PlayerId
): number {
  return state.board.tiles.filter(
    (tile) =>
      tile.type === TileType.Utility &&
      tile.property?.ownerId === playerId
  ).length;
}

export function calcRentForTile(
  state: GameState,
  tile: Tile,
  diceTotal?: number
): number {
  if (!tile.property || tile.property.mortgaged) {
    return 0;
  }

  if (tile.type === TileType.Station) {
    const count = countOwnedStations(
      state,
      tile.property.ownerId!
    );

    return tile.property.baseRent * Math.max(1, count);
  }

  if (tile.type === TileType.Utility) {
    const count = countOwnedUtilities(
      state,
      tile.property.ownerId!
    );
    const multiplier = count >= 2 ? 10 : 4;

    return (diceTotal ?? 7) * multiplier;
  }

  const { baseRent, level } = tile.property;

  if (level === 0) {
    const monopoly = hasMonopoly(
      state,
      tile.property.ownerId!,
      tile.group ?? ""
    );

    return monopoly ? baseRent * 2 : baseRent;
  }

  if (level >= 5) {
    return baseRent * 10;
  }

  return baseRent * (level + 1);
}

export function canBuildHouse(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (!isBuildableLandTile(tile, playerId)) {
    return false;
  }

  if (!hasMonopoly(state, playerId, tile.group!)) {
    return false;
  }

  const level = tile.property!.level;

  if (level >= 4) {
    return false;
  }

  if (level !== minGroupLevel(state, playerId, tile.group!)) {
    return false;
  }

  if (state.bank.housesRemaining <= 0) {
    return false;
  }

  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  return (player?.money ?? 0) >= gameConfig.houseCost;
}

export function canBuildHotel(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (!isBuildableLandTile(tile, playerId)) {
    return false;
  }

  if (!hasMonopoly(state, playerId, tile.group!)) {
    return false;
  }

  if (tile.property!.level !== 4) {
    return false;
  }

  const group = tile.group!;
  const groupTiles = getGroupLandTiles(state, playerId, group);

  if (
    !groupTiles.every((entry) => (entry.property?.level ?? 0) >= 4)
  ) {
    return false;
  }

  if (state.bank.hotelsRemaining <= 0) {
    return false;
  }

  if (state.bank.housesRemaining < 4) {
    return false;
  }

  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  return (player?.money ?? 0) >= gameConfig.hotelCost;
}

export function buildHouse(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): GameState {
  if (!canBuildHouse(state, playerId, tileId)) {
    throw new Error(
      `Cannot build house on tile ${tileId}`
    );
  }

  const tiles = state.board.tiles.map((tile) => {
    if (tile.id !== tileId || !tile.property) {
      return tile;
    }

    return {
      ...tile,
      property: {
        ...tile.property,
        level: (tile.property.level + 1) as PropertyLevel,
      },
    };
  });

  const next: GameState = {
    ...state,
    board: {
      ...state.board,
      tiles,
    },
    bank: {
      ...state.bank,
      housesRemaining: state.bank.housesRemaining - 1,
    },
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        money: player.money - gameConfig.houseCost,
      };
    }),
  };

  return applyEconomyOutcome(next, playerId);
}

export function buildHotel(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): GameState {
  if (!canBuildHotel(state, playerId, tileId)) {
    throw new Error(
      `Cannot build hotel on tile ${tileId}`
    );
  }

  let next = updateTileLevel(state, tileId, 5);
  next = debitPlayer(next, playerId, gameConfig.hotelCost);
  next = {
    ...next,
    bank: {
      ...next.bank,
      housesRemaining: next.bank.housesRemaining + 4,
      hotelsRemaining: next.bank.hotelsRemaining - 1,
    },
  };

  return applyEconomyOutcome(next, playerId);
}

export function canSellHouse(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (!isBuildableLandTile(tile, playerId)) {
    return false;
  }

  const level = tile.property!.level;

  if (level <= 0) {
    return false;
  }

  const group = tile.group!;

  if (level === 5) {
    return state.bank.housesRemaining >= 4;
  }

  return level === maxGroupLevel(state, playerId, group);
}

export function sellHouse(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): GameState {
  if (!canSellHouse(state, playerId, tileId)) {
    throw new Error(`Cannot sell house on tile ${tileId}`);
  }

  const tile = getTile(state, tileId);
  const level = tile.property!.level;

  if (level === 5) {
    let next = updateTileLevel(state, tileId, 4);
    const refund = Math.floor(gameConfig.hotelCost / 2);

    next = creditPlayer(next, playerId, refund);
    next = {
      ...next,
      bank: {
        ...next.bank,
        housesRemaining: next.bank.housesRemaining - 4,
        hotelsRemaining: next.bank.hotelsRemaining + 1,
      },
    };

    return applyEconomyOutcome(next, playerId);
  }

  let next = updateTileLevel(
    state,
    tileId,
    (level - 1) as PropertyLevel
  );
  const refund = Math.floor(gameConfig.houseCost / 2);

  next = creditPlayer(next, playerId, refund);
  next = {
    ...next,
    bank: {
      ...next.bank,
      housesRemaining: next.bank.housesRemaining + 1,
    },
  };

  return applyEconomyOutcome(next, playerId);
}

export function canSellProperty(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (
    !tile.property ||
    tile.property.ownerId !== playerId ||
    tile.property.mortgaged
  ) {
    return false;
  }

  if (tile.group && groupHasBuildings(state, playerId, tile.group)) {
    return false;
  }

  return true;
}

export function sellProperty(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): GameState {
  if (!canSellProperty(state, playerId, tileId)) {
    throw new Error(`Cannot sell property tile ${tileId}`);
  }

  const tile = getTile(state, tileId);
  const salePrice = Math.floor(
    tile.property!.price * gameConfig.mortgageRate
  );

  const tiles = state.board.tiles.map((t) => {
    if (t.id !== tileId || !t.property) {
      return t;
    }

    return {
      ...t,
      property: {
        ...t.property,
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
      money: player.money + salePrice,
      ownedTileIds: player.ownedTileIds.filter((id) => id !== tileId),
    };
  });

  return {
    ...state,
    board: { ...state.board, tiles },
    players,
  };
}

export function canMortgage(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (
    !tile.property ||
    tile.property.ownerId !== playerId ||
    tile.property.mortgaged ||
    tile.property.level !== 0
  ) {
    return false;
  }

  if (
    tile.group &&
    groupHasBuildings(state, playerId, tile.group)
  ) {
    return false;
  }

  return true;
}

export function canUnmortgage(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): boolean {
  const tile = getTile(state, tileId);

  if (
    !tile.property ||
    tile.property.ownerId !== playerId ||
    !tile.property.mortgaged
  ) {
    return false;
  }

  const cost = Math.ceil(
    tile.property.price * gameConfig.mortgageRate * 1.1
  );

  const player = state.players.find(
    (entry) => entry.id === playerId
  );

  return (player?.money ?? 0) >= cost;
}

export function toggleMortgage(
  state: GameState,
  playerId: PlayerId,
  tileId: number
): GameState {
  const tile = getTile(state, tileId);

  if (!tile.property || tile.property.ownerId !== playerId) {
    throw new Error(`Cannot mortgage tile ${tileId}`);
  }

  if (tile.property.mortgaged) {
    if (!canUnmortgage(state, playerId, tileId)) {
      throw new Error(`Cannot unmortgage tile ${tileId}`);
    }

    const cost = Math.ceil(
      tile.property.price * gameConfig.mortgageRate * 1.1
    );

    return applyEconomyOutcome(
      updateMortgageState(state, tileId, false, playerId, cost),
      playerId
    );
  }

  if (!canMortgage(state, playerId, tileId)) {
    throw new Error(`Cannot mortgage tile ${tileId}`);
  }

  const credit = Math.floor(
    tile.property.price * gameConfig.mortgageRate
  );

  return applyEconomyOutcome(
    updateMortgageState(
      state,
      tileId,
      true,
      playerId,
      -credit
    ),
    playerId
  );
}

function updateMortgageState(
  state: GameState,
  tileId: number,
  mortgaged: boolean,
  playerId: PlayerId,
  moneyDelta: number
): GameState {
  const tiles = state.board.tiles.map((tile) => {
    if (tile.id !== tileId || !tile.property) {
      return tile;
    }

    return {
      ...tile,
      property: {
        ...tile.property,
        mortgaged,
      },
    };
  });

  return {
    ...state,
    board: {
      ...state.board,
      tiles,
    },
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        money: player.money - moneyDelta,
      };
    }),
  };
}
