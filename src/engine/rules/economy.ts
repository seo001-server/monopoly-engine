import { gameConfig } from "@/data/config";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";
import type { Tile, TileId } from "@/engine/domain/Tile";

import { assignOwner, canBuy, getTile } from "./land";
import { calcRentForTile } from "./property";
import { applyEconomyOutcome } from "./victory";

export function calcRent(
  state: GameState,
  tile: Tile,
  diceTotal?: number
): number {
  return calcRentForTile(state, tile, diceTotal);
}

export function transferMoney(
  state: GameState,
  fromId: PlayerId,
  toId: PlayerId,
  amount: number
): GameState {
  const players = state.players.map((player) => {
    if (player.id === fromId) {
      return {
        ...player,
        money: player.money - amount,
      };
    }

    if (player.id === toId) {
      return {
        ...player,
        money: player.money + amount,
      };
    }

    return player;
  });

  return {
    ...state,
    players,
  };
}

export function buyProperty(
  state: GameState,
  playerId: PlayerId,
  tileId: TileId
): GameState {
  if (!canBuy(state, playerId, tileId)) {
    throw new Error(
      `Cannot buy tile ${tileId} for player ${playerId}`
    );
  }

  const tile = getTile(state, tileId);
  const price = tile.property!.price;

  const debitedState: GameState = {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        money: player.money - price,
      };
    }),
  };

  return applyEconomyOutcome(
    assignOwner(debitedState, playerId, tileId),
    playerId
  );
}

export function paySalary(
  state: GameState,
  playerId: PlayerId,
  amount: number = gameConfig.passStartSalary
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

export function payTax(
  state: GameState,
  playerId: PlayerId,
  amount: number
): GameState {
  return applyEconomyOutcome(
    {
      ...state,
      players: state.players.map((player) => {
        if (player.id !== playerId) {
          return player;
        }

        return {
          ...player,
          money: player.money - amount,
        };
      }),
    },
    playerId
  );
}

export function payRent(
  state: GameState,
  payerId: PlayerId,
  tileId: TileId
): GameState {
  const tile = getTile(state, tileId);

  if (!tile.property?.ownerId) {
    throw new Error(`Tile ${tileId} has no owner to pay rent to`);
  }

  const ownerId = tile.property.ownerId;
  const rent = calcRent(state, tile, state.dice?.total);

  if (rent <= 0) {
    return state;
  }

  const paid = transferMoney(state, payerId, ownerId, rent);

  return applyEconomyOutcome(paid, payerId);
}
