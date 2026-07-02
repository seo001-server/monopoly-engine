import { describe, expect, it } from "vitest";

import { TileType } from "@/constants/TileType";
import { CardType } from "@/engine/domain/Card";
import { LandEventKind } from "@/engine/domain/Phase";
import { gameConfig } from "@/data/config";
import { createGameState } from "@/engine/createGameState";
import {
  assignOwner,
  classifyLandEvent,
  getTile,
} from "@/engine/rules/land";
import {
  drawCard,
  getCardPoolTypeForTile,
} from "@/engine/rules/card";
import {
  isInJail,
  payJailFine,
  sendToJail,
} from "@/engine/rules/jail";
import {
  isThirdDouble,
  registerDoubleRoll,
  resolveActionPhase,
} from "@/engine/rules/doubles";
import {
  buildHouse,
  calcRentForTile,
  canBuildHouse,
  hasMonopoly,
  toggleMortgage,
} from "@/engine/rules/property";
import { Phase } from "@/engine/domain/Phase";
import { rollDice } from "@/engine/rules/dice";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { SeededRandom } from "@/engine/services/SeededRandom";
import { FixedClock } from "@/engine/services/SystemClock";

function createContext(seed: number) {
  return {
    random: new SeededRandom(seed),
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  };
}

describe("M3 card rules", () => {
  it("draws from shuffled deck", () => {
    const state = createGameState({ seed: 7 });

    const chanceCount = state.cards.chance.length;
    const communityCount = state.cards.community.length;

    expect(chanceCount).toBeGreaterThanOrEqual(6);
    expect(communityCount).toBeGreaterThanOrEqual(6);

    const { state: next, card } = drawCard(
      state,
      CardType.Chance
    );

    expect(next.cards.chance.length).toBe(chanceCount - 1);
    expect(next.cards.chanceDiscard.length).toBe(1);
    expect(card.type).toBe(CardType.Chance);
  });

  it("maps tile type to card pool", () => {
    expect(getCardPoolTypeForTile(TileType.Chance)).toBe(
      CardType.Chance
    );
    expect(getCardPoolTypeForTile(TileType.Community)).toBe(
      CardType.Community
    );
  });
});

describe("M3 jail rules", () => {
  it("sends player to jail position", () => {
    const state = createGameState({ seed: 1 });
    const jailed = sendToJail(state, 1);

    expect(jailed.players[0].position).toBe(
      gameConfig.jailPosition
    );
    expect(jailed.players[0].jailTurns).toBe(
      gameConfig.maxJailTurns
    );
    expect(isInJail(jailed, 1)).toBe(true);
  });

  it("charges fine to leave jail", () => {
    let state = sendToJail(createGameState({ seed: 1 }), 1);
    const moneyBefore = state.players[0].money;

    state = payJailFine(state, 1);

    expect(state.players[0].jailTurns).toBe(0);
    expect(state.players[0].money).toBe(
      moneyBefore - gameConfig.jailFine
    );
  });

  it("classifies Go To Jail tile", () => {
    const state = createGameState({ seed: 1 });
    const goToJailTile = state.board.tiles.find(
      (tile) => tile.type === TileType.GoToJail
    );

    expect(goToJailTile).toBeDefined();
    expect(
      classifyLandEvent(state, 1, goToJailTile!.id)
    ).toBe(LandEventKind.GoToJail);
  });
});

describe("M3 doubles rules", () => {
  it("tracks consecutive doubles", () => {
    let state = createGameState({ seed: 1 });
    state = {
      ...state,
      dice: {
        lastRoll: [3, 3],
        isDouble: true,
        total: 6,
      },
    };

    state = registerDoubleRoll(state, 1);

    expect(state.turn.consecutiveDoubles).toBe(1);
    expect(resolveActionPhase(state)).toBe(Phase.WAIT_ROLL);
  });

  it("detects third double", () => {
    let state = createGameState({ seed: 1 });
    state = {
      ...state,
      turn: { ...state.turn, consecutiveDoubles: 2 },
      dice: {
        lastRoll: [4, 4],
        isDouble: true,
        total: 8,
      },
    };

    state = registerDoubleRoll(state, 1);

    expect(isThirdDouble(state)).toBe(true);
    expect(resolveActionPhase(state)).toBe(Phase.END_TURN);
  });

  it("resets doubles on non-double roll", () => {
    let state = createGameState({ seed: 1 });
    state = {
      ...state,
      turn: { ...state.turn, consecutiveDoubles: 2 },
      dice: {
        lastRoll: [2, 3],
        isDouble: false,
        total: 5,
      },
    };

    state = registerDoubleRoll(state, 1);

    expect(state.turn.consecutiveDoubles).toBe(0);
  });
});

describe("M3 property rules", () => {
  it("doubles rent with monopoly", () => {
    let state = createGameState({ seed: 1 });
    const brownTiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );

    for (const tile of brownTiles) {
      state = assignOwner(state, 1, tile.id);
    }

    expect(hasMonopoly(state, 1, "brown")).toBe(true);

    const targetId = brownTiles[0]!.id;
    const tile = getTile(state, targetId);
    const rent = calcRentForTile(state, tile);

    expect(rent).toBe(tile.property!.baseRent * 2);
  });

  it("builds house when monopoly held", () => {
    let state = createGameState({ seed: 1 });
    const brownTiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );

    for (const tile of brownTiles) {
      state = assignOwner(state, 1, tile.id);
    }

    const targetId = brownTiles[0]!.id;

    expect(canBuildHouse(state, 1, targetId)).toBe(true);

    state = buildHouse(state, 1, targetId);

    expect(
      state.board.tiles[targetId]?.property?.level
    ).toBe(1);
    expect(state.bank.housesRemaining).toBe(
      gameConfig.bank.housesRemaining - 1
    );
  });

  it("mortgages and unmortgages property", () => {
    let state = assignOwner(createGameState({ seed: 1 }), 1, 1);
    const price = state.board.tiles[1].property!.price;
    const credit = Math.floor(
      price * gameConfig.mortgageRate
    );

    state = toggleMortgage(state, 1, 1);

    expect(state.board.tiles[1].property?.mortgaged).toBe(
      true
    );
    expect(state.players[0].money).toBe(
      gameConfig.startingMoney + credit
    );

    const unmortgageCost = Math.ceil(
      price * gameConfig.mortgageRate * 1.1
    );
    state = toggleMortgage(state, 1, 1);

    expect(state.board.tiles[1].property?.mortgaged).toBe(
      false
    );
    expect(state.players[0].money).toBe(
      gameConfig.startingMoney + credit - unmortgageCost
    );
  });
});

describe("M3 dice determinism", () => {
  it("rolls deterministically with seed", () => {
    const context = createContext(99);
    const first = rollDice(createGameState({ seed: 99 }), context);
    const second = rollDice(createGameState({ seed: 99 }), {
      ...context,
      random: new SeededRandom(99),
    });

    expect(first.dice).toEqual(second.dice);
  });
});
