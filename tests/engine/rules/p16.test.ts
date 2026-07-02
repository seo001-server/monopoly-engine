import { describe, expect, it } from "vitest";

import { gameConfig } from "@/data/config";
import { createGameState } from "@/engine/createGameState";
import { assignOwner, getTile } from "@/engine/rules/land";
import {
  buildHouse,
  buildHotel,
  canBuildHouse,
  canBuildHotel,
  canMortgage,
  canSellHouse,
  sellHouse,
  toggleMortgage,
} from "@/engine/rules/property";

function ownMonopoly(
  state: ReturnType<typeof createGameState>,
  playerId: number,
  group: string
) {
  let next = state;

  for (const tile of state.board.tiles.filter(
    (entry) => entry.group === group
  )) {
    next = assignOwner(next, playerId, tile.id);
  }

  return next;
}

describe("P1-6 property development", () => {
  it("requires even building across a color group", () => {
    let state = ownMonopoly(createGameState({ seed: 1 }), 1, "brown");
    const tiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );
    const firstId = tiles[0]!.id;
    const secondId = tiles[1]!.id;

    expect(canBuildHouse(state, 1, firstId)).toBe(true);

    state = buildHouse(state, 1, firstId);

    expect(canBuildHouse(state, 1, firstId)).toBe(false);
    expect(canBuildHouse(state, 1, secondId)).toBe(true);
  });

  it("builds hotel when entire group has four houses", () => {
    let state = ownMonopoly(createGameState({ seed: 1 }), 1, "brown");
    const tiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );

    for (let round = 0; round < 4; round += 1) {
      for (const tile of tiles) {
        state = buildHouse(state, 1, tile.id);
      }
    }

    const targetId = tiles[0]!.id;

    expect(canBuildHotel(state, 1, targetId)).toBe(true);

    const housesBefore = state.bank.housesRemaining;
    const hotelsBefore = state.bank.hotelsRemaining;
    const moneyBefore = state.players[0].money;

    state = buildHotel(state, 1, targetId);

    expect(
      getTile(state, targetId).property?.level
    ).toBe(5);
    expect(state.bank.housesRemaining).toBe(
      housesBefore + 4
    );
    expect(state.bank.hotelsRemaining).toBe(
      hotelsBefore - 1
    );
    expect(state.players[0].money).toBe(
      moneyBefore - gameConfig.hotelCost
    );
  });

  it("sells houses evenly and refunds half cost", () => {
    let state = ownMonopoly(createGameState({ seed: 1 }), 1, "brown");
    const tiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );
    const firstId = tiles[0]!.id;

    for (let round = 0; round < 2; round += 1) {
      for (const tile of tiles) {
        state = buildHouse(state, 1, tile.id);
      }
    }

    expect(canSellHouse(state, 1, firstId)).toBe(true);

    const moneyBefore = state.players[0].money;
    const housesBefore = state.bank.housesRemaining;

    state = sellHouse(state, 1, firstId);

    expect(getTile(state, firstId).property?.level).toBe(1);
    expect(state.bank.housesRemaining).toBe(
      housesBefore + 1
    );
    expect(state.players[0].money).toBe(
      moneyBefore + Math.floor(gameConfig.houseCost / 2)
    );
    expect(canSellHouse(state, 1, firstId)).toBe(false);
  });

  it("downgrades hotel back to four houses", () => {
    let state = ownMonopoly(createGameState({ seed: 1 }), 1, "brown");
    const tiles = state.board.tiles.filter(
      (tile) => tile.group === "brown"
    );

    for (let round = 0; round < 4; round += 1) {
      for (const tile of tiles) {
        state = buildHouse(state, 1, tile.id);
      }
    }

    const targetId = tiles[0]!.id;
    state = buildHotel(state, 1, targetId);

    expect(canSellHouse(state, 1, targetId)).toBe(true);

    state = sellHouse(state, 1, targetId);

    expect(getTile(state, targetId).property?.level).toBe(4);
  });

  it("blocks mortgage when group has buildings", () => {
    let state = ownMonopoly(createGameState({ seed: 1 }), 1, "brown");
    const targetId = state.board.tiles.find(
      (tile) => tile.group === "brown"
    )!.id;

    expect(canMortgage(state, 1, targetId)).toBe(true);

    state = buildHouse(state, 1, targetId);

    expect(canMortgage(state, 1, targetId)).toBe(false);
    expect(canMortgage(state, 1, tilesSiblingId(state, targetId))).toBe(
      false
    );
  });

  it("still allows mortgage when group is clear", () => {
    let state = assignOwner(createGameState({ seed: 1 }), 1, 1);

    state = toggleMortgage(state, 1, 1);

    expect(state.board.tiles[1].property?.mortgaged).toBe(true);
  });
});

function tilesSiblingId(
  state: ReturnType<typeof createGameState>,
  tileId: number
): number {
  const group = state.board.tiles[tileId]?.group;

  return state.board.tiles.find(
    (tile) => tile.group === group && tile.id !== tileId
  )!.id;
}
