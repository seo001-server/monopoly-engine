# Engine Architecture

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Draft

---

# 1. 文档目的

本文档描述 Monopoly Engine 的 **核心运行时架构**。

读者应能回答：

- 一条 Command 如何从 UI 抵达 State？
- Handler 与 Rule 如何分工？
- Replay 与 AI Simulator 如何复用同一套 Engine？
- 为什么需要 Queue 与 Dispatcher？

Domain 字段定义见 `02-domain-model.md`；本文档聚焦 **行为与流程**。

---

# 2. 架构总览

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation                          │
│              React / CLI / AI Simulator                  │
└─────────────────────────┬───────────────────────────────┘
                          │ dispatch(command)
                          │ subscribe(state)
                          ▼
┌─────────────────────────────────────────────────────────┐
│                   Application Layer                      │
│         GameEngine · createGameEngine()                  │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                    Command Bus                           │
│    Dispatcher · CommandQueue · HandlerRegistry           │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                      Handlers                            │
│   RollDice · MovePlayer · BuyLand · NextTurn · …        │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                       Rules                              │
│   dice · movement · economy · land · turn · victory      │
└─────────────────────────┬───────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                      Domain                              │
│                    GameState                             │
└─────────────────────────────────────────────────────────┘

          ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─

                    Services (横切)
          RandomService · Logger · Clock · EventBus
```

**禁止跨层调用**：

- Rule 不得 dispatch Command
- Handler 不得直接 `Math.random()`
- React 不得 import Rule

---

# 3. Engine 生命周期

## 3.1 创建

```typescript
const engine = createGameEngine({
  seed: 12345,
  players: defaultPlayers,
  board: standardBoard,
});
```

`createGameEngine` 内部：

```
1. 构造 GameContext（注入 Services）
2. createGameState(config) → initialState
3. 实例化 HandlerRegistry 并 register 全部 Handler
4. 创建 CommandQueue（空）
5. 返回 GameEngineImpl
```

## 3.2 运行

```
Client                    GameEngineImpl
  │                              │
  │── dispatch(ROLL_DICE) ──────>│
  │                              │── processCommand()
  │                              │── notify listeners
  │<── subscribe callback ───────│
  │                              │
```

## 3.3 销毁

Engine 无全局单例。

React 组件 unmount 时：

```
useEffect(() => engine.subscribe(...), [])

return unsubscribe
```

CLI / Simulator 跑完即进程退出，无需特殊清理。

## 3.4 生命周期状态图

```mermaid
stateDiagram-v2
    [*] --> Created: createGameEngine()
    Created --> Running: 首次 dispatch / subscribe
    Running --> Running: dispatch / subscribe
    Running --> Paused: pause()（未来：网络等待）
    Paused --> Running: resume()
    Running --> Finished: victory !== null
    Finished --> [*]
```

当前 `GameEngineImpl` 已实现 **Created → Running** 的最小路径；Paused / Finished 为规划接口。

---

# 4. GameEngine API

## 4.1 接口

```typescript
export interface GameEngine {
  getState(): GameState;

  dispatch(command: Command): void;

  subscribe(listener: (state: GameState) => void): () => void;
}
```

## 4.2 扩展接口（规划）

```typescript
export interface GameEngineExtended extends GameEngine {
  /** 批量 Replay */
  replay(commands: Command[]): GameState;

  /** 导出存档 */
  serialize(): SerializedGame;

  /** 从存档恢复 */
  static deserialize(data: SerializedGame): GameEngine;

  /** 获取 Event 流 */
  getEvents(): readonly GameEvent[];
}
```

UI 只依赖最小接口；测试与 Simulator 使用 Extended。

## 4.3 为什么 dispatch 是同步的

```
dispatch(cmd)

→ 立即得到新 state

→ subscribe 同步触发
```

同步模型使：

- 单元测试简单（无 await）
- Replay 确定性（无 race）
- AI 搜索可 deep copy state 后继续

异步 Command（网络延迟）在 **Client 层** 排队，Engine 内部始终同步。

---

# 5. Command Bus

Command Bus 是 Engine 的 **神经系统**。

## 5.1 组成

| 组件 | 文件 | 职责 |
|------|------|------|
| Dispatcher | `bus/Dispatcher.ts` | 递归 dispatch 函数类型 |
| CommandQueue | `bus/CommandQueue.ts` | FIFO 队列 |
| HandlerRegistry | `bus/HandlerRegistry.ts` | CommandType → Handler 映射 |
| CommandHandler | `bus/CommandHandler.ts` | Handler 接口 |

## 5.2 Dispatcher 类型

```typescript
export type Dispatcher = (command: Command) => void;
```

Handler 通过 Dispatcher **间接** 提交后续 Command，而非直接调用另一个 Handler。

好处：

- 统一 Phase 校验
- 统一日志
- 统一 Queue 调度

## 5.3 CommandQueue 为何需要

单个 Handler 可能触发 **命令链**：

```
ROLL_DICE

↓ dispatch

MOVE_PLAYER

↓ dispatch

PASS_START（若经过起点）

↓ dispatch

LAND_EVENT

↓ dispatch

BUY_LAND 或 PAY_RENT
```

若递归同步执行，Stack 过深且难以插桩。

**标准模式**：

```
dispatch(cmd):

  queue.enqueue(cmd)

  drainQueue():

    while queue not empty:

      cmd = queue.dequeue()

      handler = registry.get(cmd.type)

      newState = handler.execute(state, cmd, context, dispatch)

      state = newState

      emitEvents()
```

`dispatch` 回调 = `queue.enqueue`，保证 **广度优先** 处理命令链。

## 5.4 HandlerRegistry

```typescript
registry.register(CommandType.ROLL_DICE, new RollDiceHandler());
registry.register(CommandType.MOVE_PLAYER, new MovePlayerHandler());
// ...
```

注册在 `createGameEngine` 时 **一次性** 完成。

重复 register 抛错，防止 Handler 被静默覆盖。

## 5.5 Command 结构

每个 Command 是 **可序列化的 Plain Object**：

```typescript
export interface RollDiceCommand {
  type: typeof CommandType.ROLL_DICE;
}

export interface MovePlayerCommand {
  type: typeof CommandType.MOVE_PLAYER;
  playerId: PlayerId;
  steps: number;
}
```

Command 不含函数、不含 DOM 引用——这是 Replay 与网络同步的基础。

## 5.6 CommandType 完整列表（规划）

| CommandType | 触发者 | 说明 |
|-------------|--------|------|
| `ROLL_DICE` | 玩家 / AI | 掷骰 |
| `MOVE_PLAYER` | RollDiceHandler | 移动棋子 |
| `PASS_START` | MovePlayerHandler | 过起点领工资 |
| `LAND_EVENT` | MovePlayerHandler | 落地判定 |
| `BUY_LAND` | 玩家 / AI | 购地 |
| `DECLINE_BUY` | 玩家 / AI | 放弃购地 |
| `PAY_RENT` | LandEventHandler | 付租 |
| `BUILD_HOUSE` | 玩家 | 建房 |
| `MORTGAGE` | 玩家 | 抵押 |
| `DRAW_CARD` | LandEventHandler | 抽卡 |
| `RESOLVE_CARD` | 玩家 / AI | 结算卡牌 |
| `NEXT_TURN` | 玩家 / Handler | 结束回合 |
| `SURRENDER` | 玩家 | 投降 |

---

# 6. Handler

Handler 负责 **业务流程编排**。

## 6.1 接口

```typescript
export interface CommandHandler<T extends Command = Command> {
  execute(
    state: GameState,
    command: T,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState;
}
```

## 6.2 Handler 可以做

- 调用 Rule 做纯计算
- 根据 Rule 结果更新 State（不可变）
- dispatch 后续 Command
- 写 Log

## 6.3 Handler 不可以做

- 直接修改 `state.players[0].money`（违反 Immutable）
- 调用 `Math.random()`（必须用 `context.random`）
- import React
- 跳过 Phase 校验（由 Bus 统一校验）

## 6.4 示例：RollDiceHandler

```
execute(state, ROLL_DICE, context, dispatch):

  1. assert phase === WAIT_ROLL

  2. nextState = diceRule.roll(state, context.random)

  3. nextState = { ...nextState, phase: MOVING }

  4. dispatch({ type: MOVE_PLAYER, playerId, steps: dice.total })

  5. return nextState
```

当前代码：

```typescript
// src/engine/handlers/RollDiceHandler.ts
const nextState = rollDice(state, context);
dispatch({
  type: CommandType.MOVE_PLAYER,
  playerId: nextState.currentPlayer,
  steps: nextState.lastDice,
});
return nextState;
```

已体现 **Handler → Rule → dispatch 链** 的模式；未来将接入 Queue 与 Phase 校验。

## 6.5 Handler 清单

| Handler | Command | 主要 Rule |
|---------|---------|-----------|
| RollDiceHandler | ROLL_DICE | diceRule |
| MovePlayerHandler | MOVE_PLAYER | movementRule |
| PassStartHandler | PASS_START | economyRule |
| LandEventHandler | LAND_EVENT | landRule |
| BuyLandHandler | BUY_LAND | economyRule, landRule |
| PayRentHandler | PAY_RENT | economyRule |
| NextTurnHandler | NEXT_TURN | turnRule, victoryRule |

每个 Handler 一个文件，单一职责。

---

# 7. Rule

Rule 是 **纯函数**，负责计算。

## 7.1 签名约定

```typescript
type Rule<Args, Result> = (state: GameState, ...args: Args) => Result;

// 若需要随机：
type RandomRule = (state: GameState, random: RandomService) => GameState;
```

## 7.2 Rule 特征

| 特征 | 要求 |
|------|------|
| 纯函数 | 相同输入 → 相同输出（Random 通过参数注入） |
| 无副作用 | 不写文件、不打日志、不 dispatch |
| 可单测 | 不依赖 Engine 实例 |
| 无 UI | 不返回 JSX |

## 7.3 Rule 模块划分

```
rules/
  dice.ts       → rollDice
  movement.ts   → calcNextPosition, passedStart
  economy.ts    → transferMoney, calcRent, paySalary
  land.ts       → canBuy, buyProperty, declineBuy
  turn.ts       → nextPlayer, canEndTurn
  victory.ts    → checkVictory, calcNetWorth
  card.ts       → drawCard, applyCardEffect
```

## 7.4 Handler vs Rule 分工示例

**购买地产**：

```
BuyLandHandler:

  if !landRule.canBuy(state, playerId, tileId):

    return state  // 或 throw InvalidCommand

  nextState = economyRule.transfer(state, playerId, bank, price)

  nextState = landRule.assignOwner(nextState, tileId, playerId)

  nextState = logRule.append(nextState, "BUY", { tileId })

  return nextState
```

Rule 不知道「购买」是 Command 触发的；它只回答「如何计算新 State」。

## 7.5 为什么不用 Reducer 一统天下

当前 `GameEngineImpl` 使用 `gameReducer` 是 **过渡实现**。

Reducer 适合：

- 简单 CRUD 型状态
- 命令之间无编排

大富翁需要 **命令链** 与 **Phase 门控**，Handler + Queue 更清晰。

目标架构：

```
gameReducer  →  删除

HandlerRegistry + Handlers  →  唯一入口
```

`reducers/` 目录中的逻辑 **迁移** 到对应 Rule。

---

# 8. Event

Event 是 State 变更的 **对外通知**，供 UI 动画与 Analytics 使用。

## 8.1 Event 与 Command 的区别

| | Command | Event |
|---|---------|-------|
| 方向 | 输入（Intent） | 输出（Fact） |
| 来源 | UI / AI / Network | Engine |
| 是否改变 State | 是 | 否 |
| 例子 | BUY_LAND | PROPERTY_PURCHASED |

## 8.2 GameEvent 定义

```typescript
export interface GameEvent {
  readonly type: EventType;
  readonly version: number;
  readonly payload: unknown;
}

export const EventType = {
  DICE_ROLLED: "DICE_ROLLED",
  PLAYER_MOVED: "PLAYER_MOVED",
  MONEY_CHANGED: "MONEY_CHANGED",
  PROPERTY_BOUGHT: "PROPERTY_BOUGHT",
  TURN_ENDED: "TURN_ENDED",
  GAME_WON: "GAME_WON",
} as const;
```

## 8.3 Event 发射时机

Handler 或 Bus 在 `state.version` 递增后：

```
events.push({ type: DICE_ROLLED, version, payload: { roll } })
```

UI 订阅 Event 播放骰子动画；State 订阅用于渲染棋盘。

## 8.4 为什么 State 变更不够还要 Event

State 只描述 **结果**。

Event 描述 **过程**：

- 玩家从 Tile 3 **动画移动** 到 Tile 9
- 金钱 **滚动减少**

Replay 可以只播 Event 做「观赏模式」，不必重新跑 Rule。

---

# 9. Service

Service 是 **横切依赖**，通过 `GameContext` 注入。

## 9.1 GameContext

```typescript
export interface GameContext {
  readonly random: RandomService;
  readonly logger: Logger;
  readonly clock: Clock;
}
```

## 9.2 RandomService

```typescript
export interface RandomService {
  nextInt(min: number, max: number): number;
  shuffle<T>(array: readonly T[]): T[];
}
```

生产：`RandomServiceImpl(seed)` — 确定性 PRNG。

测试：`FixedRandomService([3, 4, 6, 1])` — 固定序列。

## 9.3 Logger

```typescript
export interface Logger {
  debug(message: string, meta?: object): void;
  info(message: string, meta?: object): void;
  warn(message: string, meta?: object): void;
  error(message: string, meta?: object): void;
}
```

Engine 不写 `console.log`；全部走 Logger。

CLI 可设为 silent；Debug 模式可输出 Command trace。

## 9.4 Clock

```typescript
export interface Clock {
  now(): number;
}
```

日志 timestamp、Replay 时间轴、Speed run 均依赖 Clock。

测试：`FixedClock(0)`。

## 9.5 依赖注入的好处

```
同一套 Engine

+ RandomServiceImpl(42)     →  生产

+ FixedRandomService      →  单元测试

+ SeedFromNetwork         →  联机（未来）
```

---

# 10. 状态机（Phase 驱动）

完整 Phase 定义见 Domain 文档。

Engine 层职责：

## 10.1 Phase 校验器

```typescript
function assertValidPhase(state: GameState, command: Command): void {
  const allowed = PHASE_COMMANDS[state.phase];
  if (!allowed.includes(command.type)) {
    throw new InvalidCommandError(state.phase, command.type);
  }
}
```

在 `dispatch` 入口、`drainQueue` 每步执行。

## 10.2 Phase 转换表

| 当前 Phase | Command | 下一 Phase |
|------------|---------|------------|
| WAIT_ROLL | ROLL_DICE | MOVING |
| MOVING | MOVE_PLAYER | LAND_EVENT |
| LAND_EVENT | （内部判定） | BUY_DECISION / PAY_RENT / CARD_DRAW / END_TURN |
| BUY_DECISION | BUY_LAND | END_TURN |
| BUY_DECISION | DECLINE_BUY | END_TURN |
| PAY_RENT | PAY_RENT | END_TURN |
| END_TURN | NEXT_TURN | WAIT_ROLL |
| * | victory 触发 | GAME_OVER |

## 10.3 状态机 UML

```mermaid
flowchart LR
    subgraph TurnLoop
        A[WAIT_ROLL] -->|ROLL_DICE| B[MOVING]
        B -->|MOVE_PLAYER| C[LAND_EVENT]
        C --> D{BUY?}
        C --> E{RENT?}
        C --> F{CARD?}
        D -->|BUY/DECLINE| G[END_TURN]
        E -->|PAY| G
        F -->|RESOLVE| G
        C -->|NONE| G
        G -->|NEXT_TURN| A
    end
    G -->|VICTORY| H[GAME_OVER]
```

---

# 11. 游戏流程（完整一局）

## 11.1 人类玩家回合时序

```
1. UI 读 phase === WAIT_ROLL
2. 玩家点击 Roll → dispatch(ROLL_DICE)
3. Engine:
     RollDiceHandler → diceRule
     → dispatch(MOVE_PLAYER)
     MovePlayerHandler → movementRule
     → 若过起点 → dispatch(PASS_START)
     → dispatch(LAND_EVENT)
     LandEventHandler → 判定格子类型
     → 可能 dispatch(BUY_LAND) 或等待 UI
4. phase === BUY_DECISION
5. UI 显示 BuyDialog
6. 玩家确认 → dispatch(BUY_LAND)
7. BuyLandHandler → economyRule + landRule
8. 玩家点击 End Turn → dispatch(NEXT_TURN)
9. NextTurnHandler → turnRule → phase = WAIT_ROLL
```

## 11.2 命令链示例（ASCII）

```
ROLL_DICE
    │
    ├─> state.dice = [3,4], total=7
    │
    └─> MOVE_PLAYER(steps=7)
            │
            ├─> position: 5 → 12
            │
            ├─> PASS_START（若跨过 0）
            │
            └─> LAND_EVENT(tile=12)
                    │
                    ├─> 无主 → phase=BUY_DECISION（停，等 UI）
                    │
                    └─> 有主 → PAY_RENT → phase=END_TURN
```

## 11.3 AI 回合

与 human 相同 Command 流，只是 **UI 换成 Simulator** 自动 dispatch。

Engine 不区分 AI / Human；`Player.isAI` 仅 Client 读取。

---

# 12. Replay 原理

## 12.1 核心思想

Replay 不录屏，录 **初始 State + Command 序列**。

```
Recording:

  snapshot₀ = engine.getState()  // 含 seed
  commands = []

  on each dispatch(cmd):
    commands.push(cmd)

Playback:

  engine = createGameEngine(snapshot₀)
  for cmd in commands:
    engine.dispatch(cmd)
  assert engine.getState() === originalFinalState
```

Deterministic + Immutable 保证 **比特级复现**。

## 12.2 Replay 数据结构

```typescript
export interface Replay {
  readonly version: string;
  readonly initialState: GameState;
  readonly commands: readonly Command[];
  readonly metadata: {
    recordedAt: number;
    playerNames: string[];
  };
}
```

## 12.3 压缩

相邻 `state.version` 差 1；无需存每步 State。

若需 Seek（跳到第 N 步）：

- 存 **checkpoint** 每 K 步一个完整 State
- Seek 时从最近 checkpoint 重放

## 12.4 Event Replay

观赏模式：

```
load Replay

for event in recordedEvents:
  ui.animate(event)
  sleep(event.duration)
```

Command Replay 用于 **验证**；Event Replay 用于 **演示**。

---

# 13. AI Simulator 原理

## 13.1 定位

AI Simulator 是 Engine 的 **Client**，与 React 平级：

```
src/
  ui/           → React Client
  simulator/    → AI Client（未来）
```

## 13.2 基本循环

```typescript
function simulateGame(engine: GameEngine, ai: AIAgent): GameState {
  while (engine.getState().victory === null) {
    const state = engine.getState();
    const player = getCurrentPlayer(state);

    if (player.isAI) {
      const command = ai.decide(state, engine.getLegalCommands());
      engine.dispatch(command);
    } else {
      // 模拟器中人类也可接 stdin 或 heuristic
    }
  }
  return engine.getState();
}
```

## 13.3 getLegalCommands

Engine 扩展 API：

```typescript
getLegalCommands(state: GameState): Command[];
```

基于 `phase` + Rule 的 `canBuy` / `canPay` 等生成 **候选 Command 列表**。

AI 只做 **选择**，不做 **计算**。

## 13.4 AI 策略层次

| 层次 | 方法 | 用途 |
|------|------|------|
| L0 Random | 随机选 legal command | 冒烟测试 |
| L1 Heuristic | 规则：有钱就买、优先垄断 | 默认 AI |
| L2 Monte Carlo | 模拟 N 局估收益 | 强 AI |
| L3 MCTS / Minimax | 搜索 Command 树 | 研究 |

所有层次共享同一 `dispatch` 入口。

## 13.5 批量模拟（Benchmark）

```
for seed in 0..9999:
  engine = createGameEngine({ seed })
  simulateGame(engine, heuristicAI)
  record(winner, rounds, duration)

输出统计：AI 胜率、平均回合数
```

Deterministic 使 Benchmark **可回归**。

---

# 14. GameContext 与 Engine 组装

## 14.1 createGameEngine 完整伪代码

```typescript
export function createGameEngine(config: GameConfig): GameEngine {
  const context: GameContext = {
    random: new SeededRandom(config.seed),
    logger: config.logger ?? new ConsoleLogger(),
    clock: config.clock ?? new SystemClock(),
  };

  const registry = new HandlerRegistry();
  registerAllHandlers(registry);

  const queue = new CommandQueue();
  let state = createGameState(config);

  const dispatch: Dispatcher = (command) => {
    queue.enqueue(command);
  };

  const drain = () => {
    while (!queue.isEmpty()) {
      const cmd = queue.dequeue()!;
      assertValidPhase(state, cmd);
      const handler = registry.get(cmd.type);
      state = handler.execute(state, cmd, context, dispatch);
      state = { ...state, version: state.version + 1 };
      emitEvents(state, cmd);
    }
  };

  return {
    getState: () => state,
    dispatch: (cmd) => { dispatch(cmd); drain(); notify(); },
    subscribe: (fn) => { /* ... */ },
  };
}
```

## 14.2 与当前实现的差距

| 能力 | 当前 | 目标 |
|------|------|------|
| Command 处理 | gameReducer | HandlerRegistry + Queue |
| Phase 校验 | 无 | assertValidPhase |
| Event | 无 | EventBus |
| Logger 注入 | 无 | GameContext.logger |
| Seeded Random | Math.random | SeededRandom |

迁移路径：先让 `GameEngineImpl` 内部调用 `drainQueue`，再逐步删除 reducer。

---

# 15. 错误处理

## 15.1 InvalidCommandError

非法 Phase、非法 playerId、余额不足等。

```
dispatch 捕获 → logger.warn → 返回原 state（不变）
```

UI 显示 toast；Replay 模式下 throw 终止。

## 15.2 InvariantViolation

开发模式 `invariant(state)` 失败 → 抛错并 dump state。

生产模式 log + 尝试恢复（读 checkpoint）。

---

# 16. 测试策略（Engine 层）

| 层级 | 测什么 | 工具 |
|------|--------|------|
| Rule | 纯函数输入输出 | vitest |
| Handler | mock dispatch，断言 state + 派发链 | vitest |
| Bus | 命令链顺序 | vitest |
| Engine | 完整回合 E2E | vitest + FixedRandom |
| Simulator | 千局不 crash | benchmark script |

Rule 测试占比应 **> 60%**。

---

# 17. 架构决策记录（摘要）

| 决策 | 理由 |
|------|------|
| Command 驱动 | Replay、Sync、Undo |
| Handler/Rule 分离 | 流程 vs 计算，可测性 |
| 同步 dispatch | AI 搜索、简单测试 |
| Queue 化命令链 | 避免深递归、统一插桩 |
| Context 注入 | Deterministic、可替换 |
| Phase 状态机 | UI 与合法性单一来源 |

完整 ADR 见 `05-development-guide.md`。

---

# 18. 总结

Monopoly Engine 的运行时架构遵循：

```
Client 发 Command

Bus 排队 + 校验 Phase

Handler 编排

Rule 计算

Immutable State 更新

Event 通知

Client 渲染
```

Replay 与 AI 不是附加功能，而是 **架构的自然推论**。

实现时以 HandlerRegistry + CommandQueue 为目标；现有 reducer 是过渡，不应继续扩展。
