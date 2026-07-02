/**
 * E2E Tests — 完整对局 + 新 Command 覆盖
 */

import { describe, expect, it } from "vitest";

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { createGameEngine } from "@/engine/createGameEngine";
import { createGameState } from "@/engine/createGameState";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { isInJail } from "@/engine/rules/jail";
import { NullLogger } from "@/engine/services/LoggerImpl";
import { FixedClock } from "@/engine/services/SystemClock";
import { assignOwner } from "@/engine/rules/land";
import {
  canSellProperty,
  sellProperty,
} from "@/engine/rules/property";
import {
  declareBankrupt,
  checkVictory,
} from "@/engine/rules/victory";

function createTestEngine(seed = 42) {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });
}

function resolveAllPhases(
  engine: ReturnType<typeof createGameEngine>
): boolean {
  for (let guard = 0; guard < 50; guard++) {
    const state = engine.getState();

    if (state.victory || state.phase === Phase.GAME_OVER) {
      return true;
    }

    const player = getCurrentPlayer(state);

    switch (state.phase) {
      case Phase.BUY_DECISION: {
        const tile = state.board.tiles[player.position];
        const price = tile.property?.price ?? 0;

        if (player.money >= price) {
          engine.dispatch({
            type: CommandType.BUY_LAND,
            playerId: player.id,
            tileId: player.position,
          });
        } else {
          engine.dispatch({
            type: CommandType.DECLINE_BUY,
            playerId: player.id,
            tileId: player.position,
          });
        }
        break;
      }

      case Phase.PAY_RENT:
        engine.dispatch({
          type: CommandType.PAY_RENT,
          playerId: player.id,
          tileId: player.position,
        });
        break;

      case Phase.CARD_DRAW:
        engine.dispatch({
          type: CommandType.RESOLVE_CARD,
          playerId: player.id,
          tileId: player.position,
        });
        break;

      case Phase.AIRPORT_SELECT: {
        const airports = state.board.tiles
          .filter((t) => t.type === "Airport" && t.id !== player.position)
          .map((t) => t.id);

        if (airports.length > 0) {
          engine.dispatch({
            type: CommandType.FLY_TO_AIRPORT,
            playerId: player.id,
            fromTileId: player.position,
            toTileId: airports[0],
          });
        } else {
          engine.dispatch({
            type: CommandType.SKIP_AIRPORT_FLY,
            playerId: player.id,
            tileId: player.position,
          });
        }
        break;
      }

      case Phase.END_TURN:
      case Phase.WAIT_ROLL:
        return false;

      default:
        return false;
    }
  }
  return false;
}

// ——————————————————————————————————————————————
// E2E: 完整对局到有人获胜
// ——————————————————————————————————————————————

describe("E2E: full game to victory", () => {
  it("reaches GAME_OVER with a winner (uses SURRENDER when cash-poor)", () => {
    const engine = createTestEngine(42);
    let rolls = 0;
    const MAX_ROLLS = 2000;
    const SURRENDER_THRESHOLD = 15000;

    while (rolls < MAX_ROLLS) {
      const state = engine.getState();

      if (state.victory || state.phase === Phase.GAME_OVER) {
        break;
      }

      const player = getCurrentPlayer(state);

      if (player.status !== PlayerStatus.Active) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
        continue;
      }

      if (
        state.phase === Phase.WAIT_ROLL &&
        player.money < SURRENDER_THRESHOLD
      ) {
        engine.dispatch({
          type: CommandType.SURRENDER,
          playerId: player.id,
        });
        continue;
      }

      if (isInJail(state, player.id)) {
        const jailPlayer = state.players.find((p) => p.id === player.id)!;

        if (jailPlayer.jailTurns === 1 && jailPlayer.money >= 50) {
          engine.dispatch({
            type: CommandType.PAY_JAIL_FINE,
            playerId: player.id,
          });
          continue;
        }
      }

      engine.dispatch({ type: CommandType.ROLL_DICE });
      rolls++;

      if (resolveAllPhases(engine)) {
        break;
      }

      const afterResolve = engine.getState();

      if (afterResolve.phase === Phase.END_TURN) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
      }
    }

    const finalState = engine.getState();

    expect(finalState.victory).not.toBeNull();
    expect(finalState.phase).toBe(Phase.GAME_OVER);
    expect(finalState.victory?.winnerId).toBeGreaterThan(0);

    const winner = finalState.players.find(
      (p) => p.id === finalState.victory!.winnerId
    );
    expect(winner?.status).toBe(PlayerStatus.Winner);
  });

  it("final state is JSON-serializable (save/load prerequisite)", () => {
    const engine = createTestEngine(99);

    for (let i = 0; i < 5; i++) {
      engine.dispatch({ type: CommandType.ROLL_DICE });
      resolveAllPhases(engine);

      const s = engine.getState();

      if (s.phase === Phase.END_TURN) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
      }
    }

    const state = engine.getState();
    const json = JSON.stringify(state);
    const restored = JSON.parse(json);

    expect(restored.id).toBe(state.id);
    expect(restored.seed).toBe(state.seed);
    expect(restored.version).toBe(state.version);
    expect(restored.players).toHaveLength(state.players.length);
  });

  it("game with different seed produces different outcomes (determinism)", () => {
    function runToTurn5(seed: number) {
      const engine = createTestEngine(seed);

      for (let i = 0; i < 5; i++) {
        engine.dispatch({ type: CommandType.ROLL_DICE });
        resolveAllPhases(engine);

        const s = engine.getState();

        if (s.phase === Phase.END_TURN) {
          engine.dispatch({ type: CommandType.NEXT_TURN });
        }
      }

      return engine.getState();
    }

    function runToTurn5Again(seed: number) {
      return runToTurn5(seed);
    }

    const a1 = runToTurn5(42);
    const a2 = runToTurn5Again(42);
    const b = runToTurn5(43);

    expect(a1.players[0].position).toBe(a2.players[0].position);
    expect(a1.players[0].money).toBe(a2.players[0].money);

    const isDifferent =
      b.players[0].position !== a1.players[0].position ||
      b.players[0].money !== a1.players[0].money;

    expect(isDifferent).toBe(true);
  });
});

// ——————————————————————————————————————————————
// SELL_PROPERTY — 卖地回银行
// ——————————————————————————————————————————————

describe("SELL_PROPERTY rule", () => {
  it("canSellProperty returns false when tile not owned", () => {
    const state = createGameState({ seed: 1 });
    const landTile = state.board.tiles.find(
      (t) => t.type === "Land" && t.property
    )!;

    expect(canSellProperty(state, 1, landTile.id)).toBe(false);
  });

  it("canSellProperty returns true when player owns tile with no buildings", () => {
    let state = createGameState({ seed: 1 });
    const landTile = state.board.tiles.find(
      (t) => t.type === "Land" && t.property
    )!;

    state = assignOwner(state, 1, landTile.id);

    expect(canSellProperty(state, 1, landTile.id)).toBe(true);
  });

  it("canSellProperty returns false when tile is mortgaged", () => {
    let state = createGameState({ seed: 1 });
    const landTile = state.board.tiles.find(
      (t) => t.type === "Land" && t.property
    )!;

    state = assignOwner(state, 1, landTile.id);
    state = {
      ...state,
      board: {
        ...state.board,
        tiles: state.board.tiles.map((t) => {
          if (t.id !== landTile.id || !t.property) return t;
          return { ...t, property: { ...t.property, mortgaged: true } };
        }),
      },
    };

    expect(canSellProperty(state, 1, landTile.id)).toBe(false);
  });

  it("sellProperty removes ownership and credits player", () => {
    let state = createGameState({ seed: 1 });
    const landTile = state.board.tiles.find(
      (t) => t.type === "Land" && t.property
    )!;
    const price = landTile.property!.price;

    state = assignOwner(state, 1, landTile.id);
    const moneyBefore = state.players.find((p) => p.id === 1)!.money;

    state = sellProperty(state, 1, landTile.id);

    const player = state.players.find((p) => p.id === 1)!;
    const tile = state.board.tiles[landTile.id];

    expect(tile.property?.ownerId).toBeNull();
    expect(player.ownedTileIds).not.toContain(landTile.id);
    expect(player.money).toBe(moneyBefore + Math.floor(price * 0.5));
  });
});

describe("SELL_PROPERTY command via engine", () => {
  it("dispatch SELL_PROPERTY succeeds and state updates", () => {
    const engine = createTestEngine(1);

    for (let i = 0; i < 3; i++) {
      engine.dispatch({ type: CommandType.ROLL_DICE });
      resolveAllPhases(engine);

      const s = engine.getState();

      if (s.phase === Phase.END_TURN) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
      }
    }

    let state = engine.getState();
    const player1 = state.players.find((p) => p.id === 1)!;

    if (player1.ownedTileIds.length === 0) {
      return;
    }

    const tileId = player1.ownedTileIds[0];
    const moneyBefore = player1.money;
    const price = state.board.tiles[tileId].property!.price;

    engine.dispatch({
      type: CommandType.SELL_PROPERTY,
      playerId: 1,
      tileId,
    });

    state = engine.getState();
    const updatedPlayer = state.players.find((p) => p.id === 1)!;

    expect(updatedPlayer.ownedTileIds).not.toContain(tileId);
    expect(updatedPlayer.money).toBe(
      moneyBefore + Math.floor(price * 0.5)
    );
  });
});

// ——————————————————————————————————————————————
// SURRENDER — 主动投降
// ——————————————————————————————————————————————

describe("SURRENDER rule", () => {
  it("declaring bankrupt removes player ownership", () => {
    let state = createGameState({ seed: 1 });
    const landTile = state.board.tiles.find(
      (t) => t.type === "Land" && t.property
    )!;

    state = assignOwner(state, 1, landTile.id);
    state = declareBankrupt(state, 1);

    const tile = state.board.tiles[landTile.id];
    const player = state.players.find((p) => p.id === 1)!;

    expect(tile.property?.ownerId).toBeNull();
    expect(player.ownedTileIds).toHaveLength(0);
    expect(player.status).toBe(PlayerStatus.Bankrupt);
  });
});

describe("SURRENDER command via engine", () => {
  it("dispatch SURRENDER bankrupts player and advances game", () => {
    const engine = createTestEngine(1);

    engine.dispatch({
      type: CommandType.SURRENDER,
      playerId: 1,
    });

    const state = engine.getState();
    const player = state.players.find((p) => p.id === 1)!;

    expect(player.status).toBe(PlayerStatus.Bankrupt);
  });

  it("last standing player wins after surrender chain", () => {
    const engine = createTestEngine(1);

    engine.dispatch({ type: CommandType.SURRENDER, playerId: 1 });
    engine.dispatch({ type: CommandType.SURRENDER, playerId: 2 });
    engine.dispatch({ type: CommandType.SURRENDER, playerId: 3 });

    const state = engine.getState();

    expect(state.victory).not.toBeNull();
    expect(state.victory?.winnerId).toBe(4);
    expect(state.phase).toBe(Phase.GAME_OVER);
  });
});

// ——————————————————————————————————————————————
// Victory / Bankruptcy edge cases
// ——————————————————————————————————————————————

describe("victory edge cases", () => {
  it("checkVictory is idempotent once game is over", () => {
    let state = createGameState({ seed: 1 });

    state = declareBankrupt(state, 1);
    state = declareBankrupt(state, 2);
    state = declareBankrupt(state, 3);
    state = checkVictory(state);

    const firstVictory = state.victory;

    state = checkVictory(state);

    expect(state.victory).toBe(firstVictory);
  });

  it("no victory when multiple active players remain", () => {
    let state = createGameState({ seed: 1 });

    state = declareBankrupt(state, 1);
    state = checkVictory(state);

    expect(state.victory).toBeNull();
  });
});
