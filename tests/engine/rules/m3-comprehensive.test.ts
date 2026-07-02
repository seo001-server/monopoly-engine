/**
 * M3 综合测试
 * 覆盖：Tax格(P1-3)、卡牌效果(P1-4)、监狱机制(P1-5)、垄断/各级租金(P1-7)、Doubles规则(P1-9)
 */

import { describe, expect, it } from "vitest";

import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { CommandType } from "@/engine/commands";

import { gameConfig } from "@/data/config";
import { createGameState } from "@/engine/createGameState";
import { createGameEngine } from "@/engine/createGameEngine";
import { getCurrentPlayer } from "@/engine/rules/helpers";

import { LandEventHandler } from "@/engine/handlers/LandEventHandler";
import { ResolveCardHandler } from "@/engine/handlers/ResolveCardHandler";
import { RollDiceHandler } from "@/engine/handlers/RollDiceHandler";
import { PayJailFineHandler } from "@/engine/handlers/PayJailFineHandler";
import { NextTurnHandler } from "@/engine/handlers/NextTurnHandler";

import { payTax } from "@/engine/rules/economy";
import {
  calcMove,
} from "@/engine/rules/movement";
import {
  handleFailedJailRoll,
  isInJail,
  sendToJail,
  hasJailFreeCard,
  useJailFreeCard,
} from "@/engine/rules/jail";
import {
  calcRentForTile,
  hasMonopoly,
  buildHouse,
  buildHotel,
} from "@/engine/rules/property";
import {
  isThirdDouble,
  registerDoubleRoll,
  resolveActionPhase,
  shouldExtraRoll,
} from "@/engine/rules/doubles";
import {
  applyCardEffectState,
  applyCollectFromEach,
  grantJailFreeCard,
  applyRepairs,
  countBuildingAssets,
} from "@/engine/rules/card";
import { assignOwner } from "@/engine/rules/land";

import { NullLogger } from "@/engine/services/LoggerImpl";
import { SeededRandom } from "@/engine/services/SeededRandom";
import { FixedClock } from "@/engine/services/SystemClock";

// 棋盘格位（44 格世界地图）
const TILE = {
  Start: 0,
  StationA: 3,    // 北京站
  Chance: 6,
  AirportA: 9,
  GoToJail: 11,
  Community: 14,
  StationB: 17,   // 上海站
  Jail: 22,
  Tax: 30,        // 所得税 $500
  // brown land: 1, 2, 4
  BrownA: 1,
  BrownB: 2,
  BrownC: 4,
  // darkblue land: 40, 42
  DarkBlueA: 40,
  DarkBlueB: 42,
} as const;

function makeContext(seed = 1) {
  return {
    random: new SeededRandom(seed),
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  };
}

function makeDispatcher(dispatched: unknown[] = []) {
  return (cmd: unknown) => {
    dispatched.push(cmd);
  };
}

function stateOnTile(tileId: number, playerId = 1) {
  const state = createGameState({ seed: 1 });

  return {
    ...state,
    phase: Phase.LAND_EVENT,
    turn: { ...state.turn, currentPlayerId: playerId },
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, position: tileId } : p
    ),
  };
}

function testEngine(seed = 42) {
  return createGameEngine({
    seed,
    logger: new NullLogger(),
    clock: new FixedClock(1000),
  });
}

// ──────────────────────────────────────────────────────────────
// P1-3  Tax 格
// ──────────────────────────────────────────────────────────────

describe("P1-3: Tax 格", () => {
  it("payTax 直接从玩家扣钱", () => {
    const state = createGameState({ seed: 1 });
    const before = state.players[0]!.money;
    const after = payTax(state, 1, 500);

    expect(after.players[0]!.money).toBe(before - 500);
  });

  it("LandEventHandler Tax 分支扣税并转 END_TURN / WAIT_ROLL", () => {
    const handler = new LandEventHandler();
    const state = stateOnTile(TILE.Tax);
    const dispatched: unknown[] = [];

    const result = handler.execute(
      state,
      { type: CommandType.LAND_EVENT, playerId: 1, tileId: TILE.Tax },
      makeContext(),
      makeDispatcher(dispatched)
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(player.money).toBe(
      state.players.find((p) => p.id === 1)!.money - 500
    );
    expect(result.phase === Phase.END_TURN || result.phase === Phase.WAIT_ROLL).toBe(true);
    expect(dispatched).toHaveLength(0);
  });

  it("Tax 扣到负数触发破产", () => {
    const base = createGameState({ seed: 1 });
    const poor = {
      ...base,
      phase: Phase.LAND_EVENT,
      players: base.players.map((p) =>
        p.id === 1 ? { ...p, position: TILE.Tax, money: 100 } : p
      ),
    };

    const after = payTax(poor, 1, 500);
    const player = after.players.find((p) => p.id === 1)!;

    expect(player.status).toBe(PlayerStatus.Bankrupt);
  });

  it("Tax 后若是 double 则继续连掷", () => {
    const base = createGameState({ seed: 1 });
    const stateWithDouble = {
      ...base,
      phase: Phase.LAND_EVENT,
      dice: { lastRoll: [3, 3] as [number, number], total: 6, isDouble: true },
      players: base.players.map((p) =>
        p.id === 1 ? { ...p, position: TILE.Tax } : p
      ),
    };

    const handler = new LandEventHandler();
    const result = handler.execute(
      stateWithDouble,
      { type: CommandType.LAND_EVENT, playerId: 1, tileId: TILE.Tax },
      makeContext(),
      makeDispatcher()
    );

    expect(result.phase).toBe(Phase.WAIT_ROLL);
  });
});

// ──────────────────────────────────────────────────────────────
// P1-4  卡牌效果
// ──────────────────────────────────────────────────────────────

describe("P1-4: calcMove 负步数", () => {
  it("后退步数产生合法位置（不为负）", () => {
    const result = calcMove(2, -3, 44);

    expect(result.position).toBe(43);
    expect(result.position).toBeGreaterThanOrEqual(0);
  });

  it("后退不算过起点", () => {
    const result = calcMove(2, -3, 44);

    expect(result.passedStartCount).toBe(0);
  });

  it("后退从 0 格出发", () => {
    const result = calcMove(0, -5, 44);

    expect(result.position).toBe(39);
    expect(result.passedStartCount).toBe(0);
  });

  it("正常前进过起点", () => {
    const result = calcMove(40, 10, 44);

    expect(result.position).toBe(6);
    expect(result.passedStartCount).toBe(1);
  });
});

describe("P1-4: 卡牌效果 PAY / RECEIVE", () => {
  it("PAY 扣减玩家金钱", () => {
    const state = createGameState({ seed: 1 });
    const before = state.players[0]!.money;
    const after = applyCardEffectState(state, 1, { kind: "PAY", amount: 100 });

    expect(after.players[0]!.money).toBe(before - 100);
  });

  it("RECEIVE 增加玩家金钱", () => {
    const state = createGameState({ seed: 1 });
    const before = state.players[0]!.money;
    const after = applyCardEffectState(state, 1, { kind: "RECEIVE", amount: 200 });

    expect(after.players[0]!.money).toBe(before + 200);
  });
});

describe("P1-4: COLLECT_FROM_EACH（生日礼物）", () => {
  it("向每位活跃玩家各转 $10", () => {
    const state = createGameState({ seed: 1 });
    const before1 = state.players[0]!.money;
    const before2 = state.players[1]!.money;
    const before3 = state.players[2]!.money;
    const before4 = state.players[3]!.money;

    const after = applyCollectFromEach(state, 1, 10);

    expect(after.players[0]!.money).toBe(before1 + 30);
    expect(after.players[1]!.money).toBe(before2 - 10);
    expect(after.players[2]!.money).toBe(before3 - 10);
    expect(after.players[3]!.money).toBe(before4 - 10);
  });

  it("applyCardEffectState COLLECT_FROM_EACH", () => {
    const state = createGameState({ seed: 1 });
    const before1 = state.players[0]!.money;

    const after = applyCardEffectState(state, 1, {
      kind: "COLLECT_FROM_EACH",
      perPlayer: 10,
    });

    expect(after.players[0]!.money).toBe(before1 + 30);
  });
});

describe("P1-4: GET_OUT_OF_JAIL 卡牌", () => {
  it("grantJailFreeCard 增加 jailFreeCards 计数", () => {
    const state = createGameState({ seed: 1 });

    expect(state.players[0]!.jailFreeCards).toBe(0);

    const after = grantJailFreeCard(state, 1);

    expect(after.players[0]!.jailFreeCards).toBe(1);
  });

  it("applyCardEffectState GET_OUT_OF_JAIL 授予出狱卡", () => {
    const state = createGameState({ seed: 1 });
    const after = applyCardEffectState(state, 1, { kind: "GET_OUT_OF_JAIL" });

    expect(after.players[0]!.jailFreeCards).toBe(1);
  });

  it("useJailFreeCard 减少 jailFreeCards 并出狱", () => {
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);
    state = grantJailFreeCard(state, 1);

    expect(isInJail(state, 1)).toBe(true);
    expect(hasJailFreeCard(state, 1)).toBe(true);

    const after = useJailFreeCard(state, 1);

    expect(isInJail(after, 1)).toBe(false);
    expect(after.players[0]!.jailFreeCards).toBe(0);
  });
});

describe("P1-4: REPAIRS 卡牌", () => {
  it("applyRepairs 按房屋/酒店数量扣费", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = assignOwner(state, 1, TILE.BrownB);
    state = assignOwner(state, 1, TILE.BrownC);
    state = buildHouse(state, 1, TILE.BrownA);
    state = buildHouse(state, 1, TILE.BrownB);

    const assets = countBuildingAssets(state, 1);

    expect(assets.houses).toBe(2);

    const before = state.players[0]!.money;
    const repaired = applyRepairs(state, 1, 25, 100);
    const expected = before - 2 * 25;

    expect(repaired.players[0]!.money).toBe(expected);
  });
});

describe("P1-4: JAIL 卡牌效果 — ResolveCardHandler 集成", () => {
  it("抽到 JAIL 卡牌后送入监狱 + END_TURN", () => {
    const engine = testEngine(1);

    for (let i = 0; i < 3; i++) {
      const state = engine.getState();
      const cp = getCurrentPlayer(state);

      engine.dispatch({ type: CommandType.ROLL_DICE });

      const after = engine.getState();

      if (after.phase === Phase.BUY_DECISION) {
        engine.dispatch({
          type: CommandType.DECLINE_BUY,
          playerId: cp.id,
          tileId: cp.position,
        });
      } else if (after.phase === Phase.PAY_RENT) {
        engine.dispatch({
          type: CommandType.PAY_RENT,
          playerId: cp.id,
          tileId: cp.position,
        });
      } else if (after.phase === Phase.CARD_DRAW) {
        engine.dispatch({
          type: CommandType.RESOLVE_CARD,
          playerId: cp.id,
          tileId: cp.position,
        });
      }

      if (engine.getState().phase === Phase.END_TURN) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
      }
    }

    const handler = new ResolveCardHandler();
    const state = createGameState({ seed: 1 });

    const stateWithCard = {
      ...state,
      phase: Phase.CARD_DRAW as typeof Phase.CARD_DRAW,
      cards: {
        ...state.cards,
        chance: [4, ...state.cards.chance.filter((id) => id !== 4)],
      },
      players: state.players.map((p) =>
        p.id === 1 ? { ...p, position: TILE.Chance } : p
      ),
    };

    const dispatched: unknown[] = [];
    const result = handler.execute(
      stateWithCard,
      { type: CommandType.RESOLVE_CARD, playerId: 1, tileId: TILE.Chance },
      makeContext(),
      makeDispatcher(dispatched)
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(player.position).toBe(gameConfig.jailPosition);
    expect(player.jailTurns).toBeGreaterThan(0);
    expect(result.phase).toBe(Phase.END_TURN);
  });
});

// ──────────────────────────────────────────────────────────────
// P1-5  监狱机制
// ──────────────────────────────────────────────────────────────

describe("P1-5: 监狱规则层", () => {
  it("handleFailedJailRoll 减少 jailTurns", () => {
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);

    expect(state.players[0]!.jailTurns).toBe(gameConfig.maxJailTurns);

    const after = handleFailedJailRoll(state, 1);

    expect(after.players[0]!.jailTurns).toBe(
      gameConfig.maxJailTurns - 1
    );
  });

  it("handleFailedJailRoll jailTurns=1 时强制支付罚金", () => {
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 1 ? { ...p, jailTurns: 1 } : p
      ),
    };

    const before = state.players[0]!.money;
    const after = handleFailedJailRoll(state, 1);

    expect(after.players[0]!.jailTurns).toBe(0);
    expect(after.players[0]!.money).toBe(before - gameConfig.jailFine);
    expect(isInJail(after, 1)).toBe(false);
  });

  it("sendToJail 重置 consecutiveDoubles", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      turn: { ...state.turn, consecutiveDoubles: 2 },
    };

    const after = sendToJail(state, 1);

    expect(after.turn.consecutiveDoubles).toBe(0);
    expect(after.players[0]!.jailTurns).toBe(gameConfig.maxJailTurns);
  });

  it("落地 GoToJail 格 → 送监狱 + END_TURN", () => {
    const handler = new LandEventHandler();
    const state = stateOnTile(TILE.GoToJail);
    const dispatched: unknown[] = [];

    const result = handler.execute(
      state,
      { type: CommandType.LAND_EVENT, playerId: 1, tileId: TILE.GoToJail },
      makeContext(),
      makeDispatcher(dispatched)
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(player.position).toBe(gameConfig.jailPosition);
    expect(player.jailTurns).toBeGreaterThan(0);
    expect(result.phase).toBe(Phase.END_TURN);
  });
});

describe("P1-5: PayJailFineHandler", () => {
  it("主动交罚金后出狱，进入 WAIT_ROLL", () => {
    const handler = new PayJailFineHandler();
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);

    const before = state.players[0]!.money;
    const result = handler.execute(
      { ...state, phase: Phase.WAIT_ROLL },
      { type: CommandType.PAY_JAIL_FINE, playerId: 1 },
      makeContext(),
      makeDispatcher()
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(isInJail(result, 1)).toBe(false);
    expect(player.money).toBe(before - gameConfig.jailFine);
    expect(result.phase).toBe(Phase.WAIT_ROLL);
  });
});

describe("P1-5: 出狱卡 (GET_OUT_OF_JAIL) + RollDiceHandler", () => {
  it("持有出狱卡时 ROLL_DICE 自动使用卡牌出狱", () => {
    const handler = new RollDiceHandler();
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 1 ? { ...p, jailFreeCards: 1 } : p
      ),
      phase: Phase.WAIT_ROLL,
    };

    const dispatched: unknown[] = [];
    const result = handler.execute(
      state,
      { type: CommandType.ROLL_DICE },
      makeContext(),
      makeDispatcher(dispatched)
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(player.jailFreeCards).toBe(0);
    expect(isInJail(result, 1)).toBe(false);
  });
});

// ──────────────────────────────────────────────────────────────
// P1-7  垄断加成租金 + 各等级
// ──────────────────────────────────────────────────────────────

describe("P1-7: Land 租金各等级", () => {
  it("0 层无垄断 = baseRent", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(calcRentForTile(state, tile)).toBe(60);
  });

  it("0 层垄断 = baseRent × 2", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = assignOwner(state, 1, TILE.BrownB);
    state = assignOwner(state, 1, TILE.BrownC);

    expect(hasMonopoly(state, 1, "brown")).toBe(true);

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(calcRentForTile(state, tile)).toBe(120);
  });

  it("level 1 = baseRent × 2", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = assignOwner(state, 1, TILE.BrownB);
    state = assignOwner(state, 1, TILE.BrownC);
    state = buildHouse(state, 1, TILE.BrownA);

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(tile.property!.level).toBe(1);
    expect(calcRentForTile(state, tile)).toBe(60 * 2);
  });

  it("level 2 = baseRent × 3", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = assignOwner(state, 1, TILE.BrownB);
    state = assignOwner(state, 1, TILE.BrownC);
    state = buildHouse(state, 1, TILE.BrownA);
    state = buildHouse(state, 1, TILE.BrownB);
    state = buildHouse(state, 1, TILE.BrownC);
    state = buildHouse(state, 1, TILE.BrownA);

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(tile.property!.level).toBe(2);
    expect(calcRentForTile(state, tile)).toBe(60 * 3);
  });

  it("level 5（酒店）= baseRent × 10", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = assignOwner(state, 1, TILE.BrownB);
    state = assignOwner(state, 1, TILE.BrownC);

    for (let level = 0; level < 4; level++) {
      state = buildHouse(state, 1, TILE.BrownA);
      state = buildHouse(state, 1, TILE.BrownB);
      state = buildHouse(state, 1, TILE.BrownC);
    }

    state = buildHotel(state, 1, TILE.BrownA);

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(tile.property!.level).toBe(5);
    expect(calcRentForTile(state, tile)).toBe(60 * 10);
  });

  it("抵押地块租金为 0", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.BrownA);
    state = {
      ...state,
      board: {
        ...state.board,
        tiles: state.board.tiles.map((t) =>
          t.id !== TILE.BrownA || !t.property
            ? t
            : { ...t, property: { ...t.property, mortgaged: true } }
        ),
      },
    };

    const tile = state.board.tiles[TILE.BrownA]!;

    expect(calcRentForTile(state, tile)).toBe(0);
  });
});

describe("P1-7: Station 租金", () => {
  it("单个 Station = baseRent × 1", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.StationA);

    const tile = state.board.tiles[TILE.StationA]!;

    expect(calcRentForTile(state, tile)).toBe(250);
  });

  it("两个 Station = baseRent × 2", () => {
    let state = createGameState({ seed: 1 });

    state = assignOwner(state, 1, TILE.StationA);
    state = assignOwner(state, 1, TILE.StationB);

    const tile = state.board.tiles[TILE.StationA]!;

    expect(calcRentForTile(state, tile)).toBe(500);
  });
});

// ──────────────────────────────────────────────────────────────
// P1-9  Doubles 规则
// ──────────────────────────────────────────────────────────────

describe("P1-9: Doubles 规则层", () => {
  it("非 doubles 重置 consecutiveDoubles", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [2, 3], total: 5, isDouble: false },
      turn: { ...state.turn, consecutiveDoubles: 2 },
    };

    const after = registerDoubleRoll(state, 1);

    expect(after.turn.consecutiveDoubles).toBe(0);
  });

  it("doubles 递增 consecutiveDoubles", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [3, 3], total: 6, isDouble: true },
      turn: { ...state.turn, consecutiveDoubles: 1 },
    };

    const after = registerDoubleRoll(state, 1);

    expect(after.turn.consecutiveDoubles).toBe(2);
  });

  it("isThirdDouble 在第三次 doubles 时为 true", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [3, 3], total: 6, isDouble: true },
      turn: { ...state.turn, consecutiveDoubles: 3 },
    };

    expect(isThirdDouble(state)).toBe(true);
  });

  it("shouldExtraRoll: doubles + 非监狱 = true", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [3, 3], total: 6, isDouble: true },
      turn: { ...state.turn, consecutiveDoubles: 1 },
    };

    expect(shouldExtraRoll(state)).toBe(true);
  });

  it("shouldExtraRoll: doubles + 在狱 = false", () => {
    let state = createGameState({ seed: 1 });

    state = sendToJail(state, 1);
    state = {
      ...state,
      dice: { lastRoll: [3, 3], total: 6, isDouble: true },
    };

    expect(shouldExtraRoll(state)).toBe(false);
  });

  it("resolveActionPhase: doubles → WAIT_ROLL", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [3, 3], total: 6, isDouble: true },
      turn: { ...state.turn, consecutiveDoubles: 1 },
    };

    expect(resolveActionPhase(state)).toBe(Phase.WAIT_ROLL);
  });

  it("resolveActionPhase: 非 doubles → END_TURN", () => {
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      dice: { lastRoll: [2, 4], total: 6, isDouble: false },
    };

    expect(resolveActionPhase(state)).toBe(Phase.END_TURN);
  });

  it("nextTurn 重置 consecutiveDoubles 为 0", () => {
    const handler = new NextTurnHandler();
    let state = createGameState({ seed: 1 });

    state = {
      ...state,
      phase: Phase.END_TURN,
      turn: { ...state.turn, consecutiveDoubles: 2 },
    };

    const after = handler.execute(
      state,
      { type: CommandType.NEXT_TURN },
      makeContext(),
      makeDispatcher()
    );

    expect(after.turn.consecutiveDoubles).toBe(0);
  });
});

describe("P1-9: 三次 doubles 送监狱 — Engine 集成", () => {
  it("三次连续 doubles 送监狱（借助 Engine 验证）", () => {
    const handler = new RollDiceHandler();

    function makeDoubleState(consecutiveDoubles: number): ReturnType<typeof createGameState> {
      const state = createGameState({ seed: 1 });

      return {
        ...state,
        phase: Phase.WAIT_ROLL,
        dice: { lastRoll: [3, 3] as [number, number], total: 6, isDouble: true },
        turn: { ...state.turn, consecutiveDoubles },
      };
    }

    const state2 = makeDoubleState(2);

    const context = {
      random: {
        nextInt: (_min: number, _max: number) => 3,
      },
      logger: new NullLogger(),
      clock: new FixedClock(1000),
    };

    const dispatched: unknown[] = [];

    const result = handler.execute(
      state2,
      { type: CommandType.ROLL_DICE },
      context,
      makeDispatcher(dispatched)
    );

    const player = result.players.find((p) => p.id === 1)!;

    expect(player.position).toBe(gameConfig.jailPosition);
    expect(player.jailTurns).toBeGreaterThan(0);
    expect(result.phase).toBe(Phase.END_TURN);
    expect(dispatched).toHaveLength(0);
  });
});
