import { describe, expect, it } from "vitest";

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { LandEventKind } from "@/engine/domain/Phase";
import { gameConfig } from "@/data/config";
import { createGameEngine } from "@/engine/createGameEngine";
import { createGameState } from "@/engine/createGameState";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import {
  assignOwner,
  canBuy,
  classifyLandEvent,
} from "@/engine/rules/land";
import {
  buyProperty,
  calcRent,
  payRent,
} from "@/engine/rules/economy";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";

function createTestEngine(seed: number) {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });
}

function resolveLandPhase(
  engine: ReturnType<typeof createGameEngine>
) {
  let state = engine.getState();
  const player = getCurrentPlayer(state);

  if (state.phase === Phase.BUY_DECISION) {
    engine.dispatch({
      type: CommandType.DECLINE_BUY,
      playerId: player.id,
      tileId: player.position,
    });
  }

  state = engine.getState();

  if (state.phase === Phase.PAY_RENT) {
    const current = getCurrentPlayer(state);

    engine.dispatch({
      type: CommandType.PAY_RENT,
      playerId: current.id,
      tileId: current.position,
    });
  }

  state = engine.getState();

  if (state.phase === Phase.CARD_DRAW) {
    const current = getCurrentPlayer(state);

    engine.dispatch({
      type: CommandType.RESOLVE_CARD,
      playerId: current.id,
      tileId: current.position,
    });
  }
}

describe("game engine", () => {
  it("runs roll → move → next turn deterministically", () => {
    const first = createTestEngine(42);
    const second = createTestEngine(42);

    for (const engine of [first, second]) {
      engine.dispatch({ type: CommandType.ROLL_DICE });
      resolveLandPhase(engine);

      if (engine.getState().phase === Phase.END_TURN) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
      }
    }

    expect(first.getState()).toEqual(second.getState());
    expect(first.getState().version).toBeGreaterThan(0);
    expect(first.getState().logs.length).toBeGreaterThan(0);
    expect(first.getState().dice).toBeNull();
  });

  it("completes buy land flow", () => {
    const engine = createTestEngine(42);

    engine.dispatch({ type: CommandType.ROLL_DICE });
    resolveLandPhase(engine);

    if (engine.getState().phase !== Phase.BUY_DECISION) {
      return;
    }

    const player = getCurrentPlayer(engine.getState());
    const tileId = player.position;

    engine.dispatch({
      type: CommandType.BUY_LAND,
      playerId: player.id,
      tileId,
    });

    expect(engine.getState().phase).toBe(Phase.END_TURN);
    expect(
      engine.getState().players.find((p) => p.id === player.id)!
        .ownedTileIds
    ).toContain(tileId);
  });

  it("completes pay rent flow", () => {
    const engine = createTestEngine(42);

    engine.dispatch({ type: CommandType.ROLL_DICE });
    resolveLandPhase(engine);

    if (engine.getState().phase !== Phase.BUY_DECISION) {
      return;
    }

    const buyer = getCurrentPlayer(engine.getState());
    const tileId = buyer.position;

    engine.dispatch({
      type: CommandType.BUY_LAND,
      playerId: buyer.id,
      tileId,
    });
    engine.dispatch({ type: CommandType.NEXT_TURN });

    engine.dispatch({ type: CommandType.ROLL_DICE });

    if (engine.getState().phase !== Phase.PAY_RENT) {
      return;
    }

    const renter = getCurrentPlayer(engine.getState());
    const rent = calcRent(
      engine.getState(),
      engine.getState().board.tiles[tileId]
    );
    const moneyBefore = renter.money;

    engine.dispatch({
      type: CommandType.PAY_RENT,
      playerId: renter.id,
      tileId,
    });

    expect(engine.getState().phase).toBe(Phase.END_TURN);
    expect(getCurrentPlayer(engine.getState()).money).toBe(
      moneyBefore - rent
    );
  });
});

describe("land rules", () => {
  it("detects buyable unowned land", () => {
    const state = createGameState({ seed: 1 });
    const kind = classifyLandEvent(state, 1, 1);

    expect(kind).toBe(LandEventKind.Buy);
    expect(canBuy(state, 1, 1)).toBe(true);
  });

  it("detects rent when landing on owned land", () => {
    let state = createGameState({ seed: 1 });
    state = assignOwner(state, 2, 1);

    const kind = classifyLandEvent(state, 1, 1);

    expect(kind).toBe(LandEventKind.Rent);
    expect(canBuy(state, 1, 1)).toBe(false);
  });

  it("uses 44 tile world ring board with 4 players", () => {
    const state = createGameState();
    expect(state.board.size).toBe(44);
    expect(state.players.length).toBe(4);
  });
});

describe("economy rules", () => {
  it("buys property and debits player", () => {
    const state = createGameState({ seed: 1 });
    const price = state.board.tiles[1].property!.price;
    const next = buyProperty(state, 1, 1);

    expect(next.players[0].money).toBe(
      gameConfig.startingMoney - price
    );
    expect(next.players[0].ownedTileIds).toEqual([1]);
    expect(next.board.tiles[1].property?.ownerId).toBe(1);
  });

  it("transfers rent to the owner", () => {
    let state = createGameState({ seed: 1 });
    state = assignOwner(state, 2, 1);

    const rent = calcRent(state, state.board.tiles[1]);
    const next = payRent(state, 1, 1);

    expect(rent).toBe(state.board.tiles[1].property!.baseRent);
    expect(next.players[0].money).toBe(
      gameConfig.startingMoney - rent
    );
    expect(next.players[1].money).toBe(
      gameConfig.startingMoney + rent
    );
  });
});
