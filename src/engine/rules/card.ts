import { TileType } from "@/constants/TileType";
import { gameConfig } from "@/data/config";
import { CardType } from "@/engine/domain/Card";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";
import type { Card, CardPools } from "@/engine/domain/Card";
import type { CardEffect } from "@/engine/domain/Card";

import { getCardDefinition } from "@/data/cards";
import { applyEconomyOutcome } from "./victory";

export function drawCard(
  state: GameState,
  poolType: CardType
): { state: GameState; card: Card } {
  const isChance = poolType === CardType.Chance;
  const deckKey = isChance ? "chance" : "community";
  const discardKey = isChance
    ? "chanceDiscard"
    : "communityDiscard";

  let deck = [...state.cards[deckKey]];
  let discard = [...state.cards[discardKey]];

  if (deck.length === 0) {
    deck = discard;
    discard = [];
  }

  const cardId = deck.shift();

  if (cardId === undefined) {
    throw new Error(`No cards left in ${poolType} deck`);
  }

  discard.push(cardId);

  const nextState: GameState = {
    ...state,
    cards: {
      ...state.cards,
      [deckKey]: deck,
      [discardKey]: discard,
    } as CardPools,
  };

  return {
    state: nextState,
    card: getCardDefinition(cardId),
  };
}

export function getCardPoolTypeForTile(
  tileType: string
): CardType {
  if (tileType === TileType.Community) {
    return CardType.Community;
  }

  return CardType.Chance;
}

export function applyCardMoney(
  state: GameState,
  playerId: PlayerId,
  amount: number,
  direction: "PAY" | "RECEIVE"
): GameState {
  const delta = direction === "PAY" ? -amount : amount;

  const next: GameState = {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) {
        return player;
      }

      return {
        ...player,
        money: player.money + delta,
      };
    }),
  };

  return applyEconomyOutcome(next, playerId);
}

export function applyCollectFromEach(
  state: GameState,
  playerId: PlayerId,
  perPlayer: number
): GameState {
  const activePayers = state.players.filter(
    (player) =>
      player.id !== playerId &&
      player.status === "Active"
  );

  let next = state;

  for (const payer of activePayers) {
    const actual = Math.min(payer.money, perPlayer);

    next = {
      ...next,
      players: next.players.map((player) => {
        if (player.id === payer.id) {
          return { ...player, money: player.money - actual };
        }

        if (player.id === playerId) {
          return { ...player, money: player.money + actual };
        }

        return player;
      }),
    };

    next = applyEconomyOutcome(next, payer.id);
  }

  return next;
}

export function grantJailFreeCard(
  state: GameState,
  playerId: PlayerId
): GameState {
  return {
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) return player;

      return {
        ...player,
        jailFreeCards: player.jailFreeCards + 1,
      };
    }),
  };
}

export function applyCardEffectState(
  state: GameState,
  playerId: PlayerId,
  effect: CardEffect
): GameState {
  switch (effect.kind) {
    case "PAY":
      return applyCardMoney(
        state,
        playerId,
        effect.amount,
        "PAY"
      );
    case "RECEIVE":
      return applyCardMoney(
        state,
        playerId,
        effect.amount,
        "RECEIVE"
      );
    case "COLLECT_FROM_EACH":
      return applyCollectFromEach(state, playerId, effect.perPlayer);
    case "GET_OUT_OF_JAIL":
      return grantJailFreeCard(state, playerId);
    case "MOVE":
    case "MOVE_TO":
    case "JAIL":
      return state;
    case "REPAIRS":
      return applyRepairs(
        state,
        playerId,
        effect.perHouse,
        effect.perHotel
      );
    default:
      return state;
  }
}

export function countBuildingAssets(
  state: GameState,
  playerId: PlayerId
): { houses: number; hotels: number } {
  let houses = 0;
  let hotels = 0;

  for (const tileId of state.players.find(
    (player) => player.id === playerId
  )?.ownedTileIds ?? []) {
    const level = state.board.tiles[tileId]?.property?.level ?? 0;

    if (level >= 5) {
      hotels += 1;
    } else {
      houses += level;
    }
  }

  return { houses, hotels };
}

export function applyRepairs(
  state: GameState,
  playerId: PlayerId,
  perHouse: number,
  perHotel: number
): GameState {
  const assets = countBuildingAssets(state, playerId);
  const amount =
    assets.houses * perHouse + assets.hotels * perHotel;

  if (amount <= 0) {
    return state;
  }

  return applyCardMoney(state, playerId, amount, "PAY");
}

export function needsMovementDispatch(
  effect: CardEffect
): effect is
  | { kind: "MOVE"; steps: number }
  | { kind: "MOVE_TO"; tileId: number } {
  return effect.kind === "MOVE" || effect.kind === "MOVE_TO";
}

export function needsJailDispatch(
  effect: CardEffect
): effect is { kind: "JAIL" } {
  return effect.kind === "JAIL";
}

export function getMoveStepsFromEffect(
  effect: CardEffect,
  state: GameState,
  playerId: PlayerId
): number {
  if (effect.kind === "MOVE") {
    return effect.steps;
  }

  if (effect.kind === "MOVE_TO") {
    const player = state.players.find(
      (entry) => entry.id === playerId
    );

    if (!player) {
      return 0;
    }

    const forward =
      (effect.tileId - player.position + state.board.size) %
      state.board.size;

    return forward;
  }

  return 0;
}

export function getOutOfJailCardValue(): number {
  return gameConfig.jailFine;
}
