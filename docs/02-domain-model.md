# Domain Model

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Draft

---

# 1. 文档目的

本文档是 Monopoly Engine **唯一的数据模型依据**。

所有 Engine 代码——Handler、Rule、Reducer、Service、测试、序列化——都必须以本文档定义的 Domain 为准。

禁止：

- 在 UI 层私自扩展 State 字段
- 在 Handler 中临时挂载未文档化的属性
- 在 Rule 中直接修改对象引用

正确做法：

```
需求变更

↓

先更新本文档

↓

再修改代码
```

Domain 层位于架构最底层，不依赖 React、Command、Handler 或任何 Service。

---

# 2. 设计原则

## 2.1 Immutable by Default

所有 Domain 类型均为 **只读数据结构**（Readonly / frozen object）。

State 变更永远通过 **返回新对象** 完成，而非 `player.money -= 100`。

## 2.2 Value Object First

能用值对象表达的，不用可变实体。

例如：

- `DiceResult` 是一次掷骰的结果，不是长期状态
- `Money` 用 `number` 表示，但 Rule 负责校验非负

## 2.3 Separation of Static vs Dynamic

| 类别 | 含义 | 示例 |
|------|------|------|
| Static Config | 开局前确定，游戏中不变 | Board 布局、Tile 定价 |
| Dynamic State | 每步 Command 后可能变化 | Player.money、Tile.ownerId |

Static Config 来自 `data/`，Dynamic State 来自 `GameState`。

## 2.4 ID 策略

所有实体使用 **稳定的数字 ID**：

- `PlayerId`: 1, 2, 3…
- `TileId`: 0…N-1（与 Board 索引一致）
- `CardId`: 卡牌池内唯一编号

禁止使用数组下标代替 ID（下标会随玩家淘汰而变化）。

## 2.5 单一 GameState 根

整个运行中的游戏只有一个 `GameState` 根对象。

Bank、Deck、Turn、Phase 都是 `GameState` 的字段或派生视图，**不是** 平行的全局单例。

---

# 3. UML 总览

## 3.1 类图（核心实体）

```mermaid
classDiagram
    direction TB

    class GameState {
        +GameId id
        +number seed
        +Phase phase
        +Turn turn
        +Board board
        +Player[] players
        +Bank bank
        +DiceState dice
        +CardPools cards
        +Victory victory
        +GameLog[] logs
        +number version
    }

    class Board {
        +TileId size
        +Tile[] tiles
    }

    class Tile {
        +TileId id
        +string name
        +TileType type
        +Property property
    }

    class Property {
        +number price
        +number baseRent
        +number level
        +PlayerId ownerId
        +boolean mortgaged
    }

    class Player {
        +PlayerId id
        +string name
        +number money
        +TileId position
        +TileId[] ownedTileIds
        +PlayerStatus status
        +boolean isAI
        +number jailTurns
    }

    class Bank {
        +number cash
        +number housesRemaining
        +number hotelsRemaining
    }

    class Turn {
        +number round
        +PlayerId currentPlayerId
        +number consecutiveDoubles
    }

    class Phase {
        <<enumeration>>
        WAIT_ROLL
        MOVING
        LAND_EVENT
        BUY_DECISION
        PAY_RENT
        CARD_DRAW
        AUCTION
        END_TURN
        GAME_OVER
    }

    class DiceState {
        +number[] lastRoll
        +boolean isDouble
        +number total
    }

    class CardPools {
        +Card[] chanceDeck
        +Card[] communityDeck
        +number[] chanceDiscard
        +number[] communityDiscard
    }

    class Card {
        +CardId id
        +CardType type
        +string title
        +string description
        +CardEffect effect
    }

    class Victory {
        +VictoryReason reason
        +PlayerId winnerId
        +PlayerId[] rankings
    }

    GameState --> Board
    GameState --> Player
    GameState --> Bank
    GameState --> Turn
    GameState --> Phase
    GameState --> DiceState
    GameState --> CardPools
    GameState --> Victory
    Board --> Tile
    Tile --> Property
```

## 3.2 状态机（Phase）

```mermaid
stateDiagram-v2
    [*] --> WAIT_ROLL

    WAIT_ROLL --> MOVING : ROLL_DICE
    MOVING --> LAND_EVENT : MOVE_PLAYER
    MOVING --> PASS_START : 经过起点

    LAND_EVENT --> BUY_DECISION : 无主地产
    LAND_EVENT --> PAY_RENT : 他人地产
    LAND_EVENT --> CARD_DRAW : 机会/命运
    LAND_EVENT --> END_TURN : 特殊格无操作

    BUY_DECISION --> END_TURN : 购买/放弃
    PAY_RENT --> END_TURN : 付租完成
    CARD_DRAW --> END_TURN : 卡牌结算

    END_TURN --> WAIT_ROLL : NEXT_TURN
    END_TURN --> GAME_OVER : 胜利条件满足

    GAME_OVER --> [*]
```

## 3.3 数据流（Command 如何改变 State）

```
Command

↓

Handler（流程）

↓

Rule（纯计算）

↓

新 GameState（Immutable）

↓

Event 通知 UI
```

Domain 本身 **不知道** Command 的存在；Command 是 Engine 层对 Domain 变更的入口描述。

---

# 4. GameState 完整设计

`GameState` 是 Engine 的 **唯一权威快照**。

## 4.1 TypeScript 定义

```typescript
export interface GameState {
  /** 对局唯一标识，用于存档与 Replay */
  readonly id: GameId;

  /** 确定性随机种子，Replay 必须复现 */
  readonly seed: number;

  /** 当前阶段，驱动 UI 与合法 Command 集合 */
  readonly phase: Phase;

  /** 回合信息 */
  readonly turn: Turn;

  /** 棋盘（Static Config + Dynamic owner 混合） */
  readonly board: Board;

  /** 所有玩家，顺序固定，淘汰不删除 */
  readonly players: readonly Player[];

  /** 银行库存（房屋、酒店、现金池） */
  readonly bank: Bank;

  /** 最近一次掷骰结果 */
  readonly dice: DiceState;

  /** 机会 / 命运卡池 */
  readonly cards: CardPools;

  /** 胜利状态，未结束时为 null */
  readonly victory: Victory | null;

  /** 结构化日志，供 UI 与 Replay 消费 */
  readonly logs: readonly GameLogEntry[];

  /** 每次 State 变更 +1，用于 React memo 与网络同步 */
  readonly version: number;
}
```

## 4.2 字段详解

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `GameId` | UUID 或递增 ID，存档文件名、Replay 索引 |
| `seed` | `number` | 传入 `RandomService`，保证 Deterministic |
| `phase` | `Phase` | 当前阶段，决定哪些 Command 合法 |
| `turn` | `Turn` | 轮次与当前玩家 |
| `board` | `Board` | 全部格子 |
| `players` | `Player[]` | 2–8 名玩家 |
| `bank` | `Bank` | 系统银行 |
| `dice` | `DiceState` | 骰子快照 |
| `cards` | `CardPools` | 洗牌后的卡堆 |
| `victory` | `Victory \| null` | 结束后填充 |
| `logs` | `GameLogEntry[]` | 追加式日志 |
| `version` | `number` | 单调递增版本号 |

## 4.3 为什么这样设计

**单一根对象** 使以下能力天然成立：

- `JSON.stringify(state)` 即可存档
- Replay = 保存 `initialState + commands[]`
- Undo = 保存 `state` 历史栈
- AI = 对 `GameState` 做搜索/评估
- 网络同步 = 同步 `version` 与 Command 流

如果把 Player、Bank 拆成全局变量，上述能力全部需要额外胶水代码。

## 4.4 初始 State 构造

由 `createGameState(config: GameConfig): GameState` 负责：

```
GameConfig

↓

加载 Board 模板（data/board.ts）

↓

创建 Player 列表

↓

初始化 Bank 库存

↓

洗牌 Chance / Community

↓

phase = WAIT_ROLL

↓

返回 GameState
```

当前代码中的 `createGameState()` 是 **子集实现**，未来将迁移到本文档的完整结构。

---

# 5. Board

棋盘是 **固定长度环形数组**。

## 5.1 定义

```typescript
export interface Board {
  /** 格子总数，等于 tiles.length */
  readonly size: number;

  /** 按 TileId 索引，TileId === 数组下标 */
  readonly tiles: readonly Tile[];
}
```

## 5.2 约束

- `size >= 4`（至少四角）
- `tiles[i].id === i`（ID 与索引一致，简化移动计算）
- 第 0 格默认为 **起点（Start）**
- Board 布局在开局后 **不可增删格子**（地图编辑器产出静态 JSON）

## 5.3 为什么用数组而非 Map

- 移动：`nextPosition = (current + steps) % size`，O(1)
- 渲染：UI 按索引顺序绘制
- 序列化：JSON 友好

`Map<TileId, Tile>` 只在 Mod 动态拼板时才有优势；首版采用数组，Mod 层做适配。

## 5.4 与 data/ 的关系

```
data/board.ts        → 默认 100 格环形棋盘（大富翁3 台北地图量级）
data/custom/*.json   → 用户自定义地图（未来）
```

Engine 读取 Template，生成带 `ownerId = null` 的 `Board` 实例。

## 5.5 地图规模（大富翁3 对齐）

| 模板 | 格数 | 参考 | 状态 |
|------|------|------|------|
| **默认（大陆环线图）** | **132** | 大富翁3 大陆地图：建地约 105 + 租地/公司/特殊格 | **当前默认** |
| 台北环线图 | 100 | 大富翁3 台北地图量级 | 可选 Mod |
| 台湾环线图 | 120 | 大富翁3 台湾地图（含岔路，本引擎简化为单环） | 远期 Mod |

**设计说明：**

- 本 Engine 采用 **单环数组** 表达路径（`TileId` 0…N−1），与大富翁3 原版 **岔路/支线** 不同；格数参考 RM3，拓扑为简化环形。
- 周长 N 与 UI 网格边长：`gridSide = N / 4 + 1`（如 **132** 格 → **34×34** 网格）
- **分散起点**：玩家均匀分布在环上（如 2 人 → 格 0、66），模拟大富翁3 从不同方位出发
- 特殊格（机场/交易所/商店/黑市/监狱等）在 `data/board.ts` 的 `SPECIAL_TILES` 中 **按格号固定**
- 经济参数（起始金、过起点工资、银行房屋库存）随格数 **同比放大**（见 `data/config.ts`）。

## 5.6 约束（更新）

- `size` 必须为 `4k + 4` 形式（k ≥ 2）：`132 = 4×32 + 4` ✓
- 推荐规模：**132**（默认大陆）、100（台北）、120（台湾）；**不再使用 40 格**

---

## 5.7 机场（Airport）

```typescript
export const TileType = {
  // ...
  Airport: "Airport",
} as const;

export interface Tile {
  // ...
  readonly airportId?: string;
}
```

| 规则 | 说明 |
|------|------|
| 触发 | 掷骰 **落地** 在机场格 → `phase = AIRPORT_SELECT` |
| 费用 | 固定 **$100**（`config.airportFlyFee`），不足则不可飞 |
| 选择 | 玩家选择 **其他** 任一机场作为目的地，或「不飞行」 |
| 效果 | `FLY_TO_AIRPORT` → 玩家 `position` 瞬移至目标机场 → `END_TURN` |
| 过起点 | 飞行 **不** 触发 `PASS_START` |

大陆默认地图含 **6** 个机场（首都、浦东、白云、双流、咸阳、地窝堡）。

## 5.8 分散起点

```typescript
/** position = floor(playerIndex × boardSize / playerCount) */
export function getPlayerStartPosition(
  playerIndex: number,
  boardSize: number,
  playerCount: number
): number;
```

开局时 `createGameState` 为每名玩家分配独立起点，**均顺时针** 前进。默认 **4 人** 局（`config.minPlayers = 4`），起点为 0、33、66、99。

---

# 6. Tile

每个格子是 Board 上的一个 **位置实体**。

## 6.1 TileType 枚举

```typescript
export const TileType = {
  Start: "Start",
  Land: "Land",
  Chance: "Chance",
  Community: "Community",
  Tax: "Tax",
  Jail: "Jail",
  GoToJail: "GoToJail",
  FreeParking: "FreeParking",
  Station: "Station",
  Utility: "Utility",
} as const;
```

不同类型携带不同附加字段；未使用的字段为 `undefined`。

## 6.2 定义

```typescript
export interface Tile {
  readonly id: TileId;
  readonly name: string;
  readonly type: TileType;

  /** 仅 Land / Station / Utility 有意义 */
  readonly property?: Property;

  /** Tax 格：固定税额 */
  readonly taxAmount?: number;

  /** 分组颜色，用于同色垄断加成 */
  readonly group?: PropertyGroup;
}
```

## 6.3 为什么 Property 嵌套在 Tile 内

大富翁中「地皮」与「格子」是 1:1 关系。

分离 `Property` 实体会引入：

```
Tile ──propertyId──> Property
```

增加同步成本，而无额外表达力。

因此采用 **嵌套值对象**：`Tile.property` 包含价格、等级、抵押状态、所有者。

## 6.4 动态字段说明

| 字段 | 静态/动态 | 说明 |
|------|-----------|------|
| `id`, `name`, `type` | 静态 | 来自地图模板 |
| `property.price` | 静态 | 购价 |
| `property.baseRent` | 静态 | 基础租金 |
| `property.level` | 动态 | 0=空地，1–4=房，5=酒店 |
| `property.ownerId` | 动态 | `null` 表示无主 |
| `property.mortgaged` | 动态 | 是否抵押 |

变更 `ownerId` 时，Handler 必须 **不可变地** 替换整个 `tiles` 数组或对应 `Tile` 对象。

---

# 7. Property

`Property` 是可买卖、可升级、可收租的 **经济实体**。

## 7.1 定义

```typescript
export interface Property {
  readonly price: number;
  readonly baseRent: number;
  readonly level: PropertyLevel;
  readonly ownerId: PlayerId | null;
  readonly mortgaged: boolean;
}

export type PropertyLevel = 0 | 1 | 2 | 3 | 4 | 5;
```

## 7.2 租金计算（Rule 职责，非 Domain）

Domain 只存 **事实**（level、ownerId）。

实际租金由 `economyRule.calcRent(tile, board, owner)` 计算，考虑：

- 基础租金表
- 同色垄断翻倍
- 房屋/酒店数量
- 抵押状态（抵押后不可收租）

## 7.3 为什么 level 用 0–5 而非 buildings[]

- 大富翁规则中每格最多 4 房 + 1 酒店
- 整数 level 比数组更紧凑，序列化更小
- Rule 查表：`RENT_TABLE[group][level]`

## 7.4 Station / Utility 变体

Station 与 Utility 的 `Property` 结构相同，但 `calcRent` 使用不同公式：

- Station：拥有数量越多，租金越高
- Utility：骰子点数 × 系数

类型复用，规则分叉——符合 Open/Closed 原则。

---

# 8. Player

玩家是 **参与对局的行为主体**。

## 8.1 定义

```typescript
export interface Player {
  readonly id: PlayerId;
  readonly characterId: CharacterId;
  readonly name: string;
  readonly money: number;
  readonly position: TileId;
  readonly ownedTileIds: readonly TileId[];
  readonly status: PlayerStatus;
  readonly isAI: boolean;
  readonly jailTurns: number;
}

export const PlayerStatus = {
  Active: "Active",
  Bankrupt: "Bankrupt",
  Winner: "Winner",
} as const;
```

`characterId` 引用 `data/characters.ts` 中大富翁3 十二位角色；`name` 与所选角色同步。

## 8.2 字段详解

| 字段 | 说明 |
|------|------|
| `characterId` | 所选角色 ID（开局选角或默认四人组） |
| `name` | 角色显示名，与 `characterId` 一致 |
| `money` | 当前现金，破产时可为负（Rule 立即触发破产流程） |
| `position` | 当前所在 TileId |
| `ownedTileIds` | 冗余索引，加速查询；必须与 Board 中 ownerId 一致 |
| `status` | Active / Bankrupt / Winner |
| `isAI` | UI 与 Simulator 用于决定是否自动 dispatch |
| `jailTurns` | 剩余监禁回合，0 表示不在监狱 |

## 8.3 双索引一致性

`Player.ownedTileIds` 与 `Tile.property.ownerId` 是 **同一关系的两个视图**。

Rule 在变更所有权时必须 **同时更新**：

```
buyProperty(state, playerId, tileId)

→ tile.property.ownerId = playerId

→ player.ownedTileIds += tileId
```

Invariant（断言）在开发模式校验一致性，防止漂移。

## 8.4 为什么不删除破产玩家

淘汰玩家仍保留在 `players[]` 中，`status = Bankrupt`。

原因：

- `PlayerId` 稳定，Replay 索引不会乱
- 排名需要完整列表
- 网络同步减少数组长度变化

## 8.5 当前代码映射

现有 `Player` 使用 `lands: number[]`，等价于 `ownedTileIds`；`money` 与 `position` 含义相同。迁移时仅做字段重命名。

---

# 9. Bank

Bank 代表 **系统托管的资源池**，不是玩家。

## 9.1 定义

```typescript
export interface Bank {
  /** 银行现金（税费、购地款流入） */
  readonly cash: number;

  /** 剩余可售房屋数量 */
  readonly housesRemaining: number;

  /** 剩余可售酒店数量 */
  readonly hotelsRemaining: number;
}
```

## 9.2 职责

| 场景 | Bank 变化 |
|------|-----------|
| 玩家购地 | `cash += price` |
| 玩家建房 | `housesRemaining -= 1` |
| 玩家拆房 | `housesRemaining += 1` |
| 支付工资（过起点） | `cash -= salary`（若采用银行无限现金模型则可省略） |

## 9.3 为什么需要 Bank 对象

若无 Bank：

- 建房上限无法表达
- 房屋回收无法追踪
- 未来「银行破产」变体规则无法扩展

Bank 是 **规则参数的容器**，不是 Actor。

---

# 10. Turn

Turn 描述 **时间与轮换**，不包含 Phase。

## 10.1 定义

```typescript
export interface Turn {
  /** 从 1 开始，所有玩家各走一次 = +1 */
  readonly round: number;

  /** 当前行动玩家 */
  readonly currentPlayerId: PlayerId;

  /** 本回合连续掷出 doubles 次数，第三次送监狱 */
  readonly consecutiveDoubles: number;
}
```

## 10.2 round 何时递增

当 `currentPlayerId` 从最后一名玩家切换回第一名时：

```
nextPlayer:

  nextIndex = (currentIndex + 1) % playerCount

  if nextIndex === 0:

    round += 1
```

与现有 `turn.ts` 中 `nextPlayer` 逻辑一致。

## 10.3 为什么 Turn 与 Phase 分离

| 概念 | 回答的问题 |
|------|------------|
| Turn | **谁** 的回合？第 **几** 轮？ |
| Phase | 回合 **内** 进行到哪一步？ |

合并会导致状态爆炸，例如 `PLAYER2_ROLLING`、`PLAYER2_BUYING`…

分离后 Phase 枚举长度固定，与玩家数量无关。

---

# 11. Phase

Phase 是 **回合内状态机** 的当前节点。

## 11.1 定义

```typescript
export const Phase = {
  WAIT_ROLL: "WAIT_ROLL",
  MOVING: "MOVING",
  LAND_EVENT: "LAND_EVENT",
  BUY_DECISION: "BUY_DECISION",
  PAY_RENT: "PAY_RENT",
  CARD_DRAW: "CARD_DRAW",
  AUCTION: "AUCTION",
  END_TURN: "END_TURN",
  GAME_OVER: "GAME_OVER",
} as const;

export type Phase = (typeof Phase)[keyof typeof Phase];
```

## 11.2 合法 Command 矩阵（摘要）

| Phase | 合法 Command |
|-------|--------------|
| WAIT_ROLL | `ROLL_DICE` |
| MOVING | `MOVE_PLAYER`（通常由 Handler 自动 dispatch） |
| LAND_EVENT | `LAND_EVENT` |
| BUY_DECISION | `BUY_LAND`, `DECLINE_BUY` |
| PAY_RENT | `PAY_RENT` |
| CARD_DRAW | `RESOLVE_CARD` |
| END_TURN | `NEXT_TURN` |
| GAME_OVER | 无 |

Engine 在 `dispatch` 入口校验 Phase，非法 Command 直接 reject 并写日志。

## 11.3 UI 如何消费 Phase

React **不** 推断流程，只读 `state.phase`：

```
phase === BUY_DECISION → 显示 BuyDialog

phase === WAIT_ROLL && isCurrentHuman → 显示 RollButton
```

---

# 12. Dice

## 12.1 定义

```typescript
export interface DiceState {
  /** 两颗骰子，如 [3, 4] */
  readonly lastRoll: readonly [number, number];

  /** 是否 doubles */
  readonly isDouble: boolean;

  /** 点数之和，移动步数 */
  readonly total: number;
}
```

## 12.2 与 RandomService 的关系

掷骰 **不是** Domain 自发的：

```
RollDiceHandler

↓

diceRule.roll(context.random)

↓

写入 state.dice

↓

dispatch MOVE_PLAYER(steps = total)
```

`RandomService` 注入 `GameContext`，保证 Seed 可控。

## 12.3 为什么单独 DiceState 而非 lastDice: number

当前代码使用 `lastDice?: number` 是 **简化版**。

完整版需要 doubles 规则：

-  doubles → 再掷一次
- 连续三次 doubles → 送监狱

必须保留两颗骰子的原始值。

---

# 13. Card

## 13.1 定义

```typescript
export interface Card {
  readonly id: CardId;
  readonly type: CardType;
  readonly title: string;
  readonly description: string;
  readonly effect: CardEffect;
}

export const CardType = {
  Chance: "Chance",
  Community: "Community",
} as const;

export type CardEffect =
  | { kind: "MOVE"; steps: number }
  | { kind: "MOVE_TO"; tileId: TileId }
  | { kind: "PAY"; amount: number }
  | { kind: "RECEIVE"; amount: number }
  | { kind: "JAIL" }
  | { kind: "GET_OUT_OF_JAIL" }
  | { kind: "REPAIRS"; perHouse: number; perHotel: number };
```

## 13.2 CardPools

```typescript
export interface CardPools {
  readonly chance: readonly CardId[];
  readonly community: readonly CardId[];
  readonly chanceDiscard: readonly CardId[];
  readonly communityDiscard: readonly CardId[];
}
```

运行时只存 **ID 顺序**；Card 定义来自 `data/cards.ts` 静态表。

## 13.3 为什么 effect 用 Discriminated Union

卡牌效果种类有限且可扩展。

Union 使 Rule 可以 `switch (effect.kind)`  exhaustiveness check，避免字符串魔法值。

新增效果 = 新增 union 分支 + 新 Handler，不修改旧 Card。

---

# 14. Victory

## 14.1 定义

```typescript
export interface Victory {
  readonly reason: VictoryReason;
  readonly winnerId: PlayerId;
  readonly rankings: readonly PlayerId[];
}

export const VictoryReason = {
  LastStanding: "LastStanding",
  RoundLimit: "RoundLimit",
  NetWorth: "NetWorth",
  Surrender: "Surrender",
} as const;
```

## 14.2 触发时机

`victoryRule.check(state)` 在以下 Command 后调用：

- `PAY_RENT`（对方破产）
- `BUY_LAND` / 建房（现金归零）
- `NEXT_TURN`（回合上限）
- `SURRENDER`

非 null 时：

```
phase → GAME_OVER

停止接受游戏 Command
```

## 14.3 rankings 计算

按 **净资产** 降序：现金 + 未抵押地产市价 + 建筑成本回收价。

Domain 存结果，计算在 `victoryRule`。

---

# 15. GameLogEntry

结构化日志，与 `logs: string[]` 不同。

```typescript
export interface GameLogEntry {
  readonly version: number;
  readonly timestamp: number;
  readonly type: LogType;
  readonly payload: Record<string, unknown>;
}
```

UI 的 `TransactionLog` 只消费 `logs`，不自行拼接字符串。

---

# 16. 实体关系总结

```
GameState
├── turn.currentPlayerId ──> Player.id
├── players[].position ──> Tile.id
├── players[].ownedTileIds ──> Tile.id
├── board.tiles[].property.ownerId ──> Player.id
├── victory.winnerId ──> Player.id
└── dice ──> 驱动 MOVING phase
```

---

# 17. 与现有代码的差异与迁移

| 现有 | 目标 | 动作 |
|------|------|------|
| `src/models/*` | `src/engine/domain/*` | 移动并重命名 |
| `currentPlayerIndex` | `turn.currentPlayerId` | 用 ID 代替下标 |
| `lastDice?: number` | `dice: DiceState` | 扩展结构 |
| 无 `phase` | `phase: Phase` | 新增状态机 |
| 无 `bank` | `bank: Bank` | 新增 |
| 无 `victory` | `victory: Victory \| null` | 新增 |
| `lands[]` | `ownedTileIds[]` | 重命名 |

迁移原则：**先补 Domain 类型，再让 Handler 编译通过，最后删旧 models**。

---

# 18. Invariants（开发模式断言）

以下不变量必须在每次 State 变更后成立：

1. `board.tiles.length === board.size`
2. 对每个 `Tile`：`property.ownerId === null` 当且仅当无玩家 `ownedTileIds` 包含该 tile
3. `turn.currentPlayerId` 指向的玩家 `status === Active`
4. `phase === GAME_OVER` 当且仅当 `victory !== null`
5. 所有 `money` 为整数
6. `version` 严格递增

由 `utils/invariant.ts` 在 dev 环境执行。

---

# 19. 总结

Domain Model 的设计目标：

1. **一个 GameState 统治一切** — 存档、Replay、Sync 零成本
2. **Immutable** — 时间旅行与 AI 搜索
3. **Static/Dynamic 分离** — 地图 Mod 与对局状态解耦
4. **Phase 状态机** — UI 与 Command 合法性唯一来源
5. **ID 稳定** — 玩家淘汰、网络延迟不破坏引用

本文档随后续规则扩展而版本递增；任何字段变更必须同步更新 UML 与 Invariants。

扩展玩法（股市 / 道具 / 商店 / 黑市）见 **§20**。

---

# 20. 扩展系统：股市 / 道具 / 商店 / 黑市

Version: v0.6 Draft（2026-06-30）

> 本节描述在标准大富翁骨架之上的四项扩展。与 §13 `Card`（机会/命运，抽即生效）**严格区分**；本节统一使用 **Item（道具）** 术语。

## 20.1 设计摘要

| 系统 | 入口 | 核心行为 |
|------|------|----------|
| 道具 | `WAIT_ROLL` 主动使用；免租被动生效 | 背包囤积，玩家间不可交易 |
| 商店 | 踩 `Shop` 格 | 固定价目表购买道具 |
| 黑市 | 踩 `BlackMarket` 格 | 独立价目/货表购买道具 |
| 股市 | 移动路径含 `StockExchange` | **中途停在交易所** → 确认/交易 → **再继续** 至最终格 |

**已确认的产品规则：**

- 废弃对手道具：**随机**选取对手背包中一张
- 夺取对手道具：**使用者指定**对手背包中的 `itemId`
- 免租卡：**持有即生效**，下次应付租金时自动消耗一张并免付
- 道具使用时机：**仅回合开始前**（`WAIT_ROLL`，当前玩家）
- 背包：**暂不设上限**
- 商店与黑市为不同格子，一次移动只落一格，**不存在同回合双入口**

## 20.2 TileType 扩展

```typescript
export const TileType = {
  // ... 现有类型
  StockExchange: "StockExchange",
  Shop: "Shop",
  BlackMarket: "BlackMarket",
} as const;
```

| 格型 | 落地行为 |
|------|----------|
| `StockExchange` | **不**在 `LAND_EVENT` 处理；见 §20.6 **移动中断**流程 |
| `Shop` | 最终停留格为 Shop 时 → `phase → SHOP` |
| `BlackMarket` | 最终停留格为 BlackMarket 时 → `phase → BLACK_MARKET` |

移动规划时，若本步路径 **包含** 交易所格，须 **先停在交易所** 完成 §20.6 流程，再前进至掷骰终态格。**例外：起点已在交易所格 → 不触发交易所逻辑，按普通移动一次走完。** 每步掷骰最多中断一次（路径上第一次 **进入** 交易所，不含起点本身）。

## 20.3 Item（道具）

### 20.3.1 静态定义（`data/items.ts`）

```typescript
export type ItemId = number;

export const ItemKind = {
  RentImmunity: "RentImmunity",
  DiscardOpponentItem: "DiscardOpponentItem",
  StealOpponentItem: "StealOpponentItem",
} as const;

export interface ItemDefinition {
  readonly id: ItemId;
  readonly kind: ItemKind;
  readonly name: string;
  readonly description: string;
  /** 商店标价；黑市可覆盖 */
  readonly shopPrice: number;
}
```

### 20.3.2 MVP 道具效果

| kind | 名称（示例） | 触发方式 | 效果 |
|------|--------------|----------|------|
| `RentImmunity` | 免租卡 | **被动** | 玩家背包中存在时，下次 `PAY_RENT` 自动跳过支付并 **移除一张** 免租卡 |
| `DiscardOpponentItem` | 废弃卡 | **主动** `USE_ITEM` | 指定一名 `inventory.length >= 1` 的对手，**随机**移除其一张道具 |
| `StealOpponentItem` | 夺取卡 | **主动** `USE_ITEM` | 指定对手 + 指定 `targetItemId`（须属于对手背包），该道具 **转移** 至当前玩家 |

**约束：**

- 玩家间 **不可** 赠送、出售、交换道具
- 废弃/夺取的目标必须满足 `target.inventory.length >= 1`；夺取时 `targetItemId` 必须存在于目标背包
- 主动道具仅在 `phase === WAIT_ROLL` 且为当前玩家时可 `USE_ITEM`
- 免租卡 **不需要** 在 `WAIT_ROLL` 主动使用

### 20.3.3 Player 扩展字段

```typescript
export interface Player {
  // ... 现有字段
  /** 道具背包；同 id 可重复（多张同类卡） */
  readonly inventory: readonly ItemId[];
  /** 股票持仓 */
  readonly portfolio: readonly StockHolding[];
}

export interface StockHolding {
  readonly stockId: StockId;
  readonly shares: number;
  /** 购入均价（加权平均），用于 UI「购入价」展示 */
  readonly avgCost: number;
}
```

## 20.4 商店

### 20.4.1 静态配置（`data/shop.ts`）

```typescript
export interface ShopListing {
  readonly itemId: ItemId;
  readonly price: number; // 默认可等于 ItemDefinition.shopPrice
}

export interface ShopCatalog {
  readonly listings: readonly ShopListing[];
}
```

### 20.4.2 流程

1. 踩 `Shop` 格 → `phase = SHOP`
2. UI 展示 **固定 catalog**（**全部 3 种** MVP 道具卡，见 `data/shop.ts`）
3. 玩家 `BUY_ITEM` 或 `LEAVE_SHOP`
4. `BUY_ITEM`：`money >= price` → 扣款、道具入背包、写日志；可连续购买
5. `LEAVE_SHOP` → 进入 `END_TURN`（或按现有落地后流程衔接）

## 20.5 黑市

与商店共用交易 Rule，差异在 **格型**、**货表生成方式** 与 **价格**（`data/blackMarket.ts`）。

- 售卖范围与商店相同：**全部 3 种 MVP 道具卡**
- **每次进入**黑市（`phase → BLACK_MARKET`）时，用 `SeededRandom` 生成当次货表：
  - 随机 **3～5** 个 listing 条目
  - **允许重复**（同一 `itemId` 可出现多次，分别购买）
- 离开后再进入 → **重新刷新** 货表
- 流程同 §20.4.2，Command 为 `BUY_ITEM` / `LEAVE_BLACK_MARKET`

```typescript
export interface BlackMarketState {
  /** 本次进入黑市时的随机货表；未在黑市 Phase 时可为空 */
  readonly currentListings: readonly ShopListing[];
}
```

## 20.6 股市

### 20.6.1 静态定义（`data/stocks.ts`）

```typescript
export type StockId = number;

export interface StockDefinition {
  readonly id: StockId;
  readonly name: string;
  readonly initialPrice: number;
}
```

### 20.6.2 MarketState

```typescript
export interface StockQuote {
  readonly stockId: StockId;
  /** 当前单价 */
  readonly price: number;
  /** 相对上一快照的涨跌比，如 0.052 表示 +5.2% */
  readonly changeRate: number;
}

export interface MarketState {
  readonly quotes: readonly StockQuote[];
}
```

`tickMarket` 规则（确认 `ENTER_STOCK_EXCHANGE` 后执行）：

- 共 **10** 只股票（`data/stocks.ts`）
- 每只独立随机：`changeRate = randomSign × random(0.10, 0.50)`，即 **10%～50%** 幅度、方向随机
- `newPrice = round(price × (1 + changeRate))`，写入 `StockQuote.changeRate` 供 UI 红涨绿跌展示

`GameState` 新增字段：

```typescript
export interface GameState {
  // ... 现有字段
  readonly market: MarketState;
  /** 黑市当次随机货表；见 §20.5 */
  readonly blackMarket: BlackMarketState;
  /** 移动被交易所中断时的续行信息；无中断时为 null */
  readonly moveResume: MoveResume | null;
}

/** 掷骰移动在交易所暂停后，尚未走完的剩余路程 */
export interface MoveResume {
  /** 续行剩余步数（交易所格上为 0 表示终态即交易所） */
  readonly remainingSteps: number;
  /** 本次掷骰原定终态格，供 UI 与 Rule 校验 */
  readonly finalDestination: TileId;
}
```

### 20.6.3 移动中断与续行（核心流程）

股市 **不是**「走完全程再弹窗」，而是 **移动途中打断**：

```
ROLL_DICE → MOVING → MOVE_PLAYER（规划）
  ↓
Rule: planMove(from, steps, exchangeTileId)
  ↓
路径是否包含交易所？
  ├─ 否 → 一次走完全程 → PASS_START（若经过）→ LAND_EVENT（终态格）
  └─ 是 →
        ① 玩家位置设为 **交易所格**（尚未到终态）
        ② 写入 moveResume { remainingSteps, finalDestination }
        ③ 本段若经过起点 → PASS_START（仅算 **起点→交易所** 这一段）
        ④ phase → STOCK_EXCHANGE_PROMPT
              ↓
        UI：「是否进入交易所？」
              ├─ DECLINE_STOCK_EXCHANGE
              │     → 不 tickMarket → RESUME_MOVE（见下）
              └─ ENTER_STOCK_EXCHANGE
                    → tickMarket（各股随机 ±N%）
                    → phase → STOCK_TRADE
                    → BUY / SELL / LEAVE_STOCK_EXCHANGE
                    → LEAVE → RESUME_MOVE
```

**RESUME_MOVE（续行，Handler 内自动 dispatch 或等价步骤）：**

```
在交易所格上，前进 moveResume.remainingSteps 步
  → 玩家 position = finalDestination（或 remaining 为 0 则仍在交易所）
  → 续行段若经过起点 → PASS_START
  → 清空 moveResume
  → phase → LAND_EVENT（按 **最终停留格** 处理购地/收租/Shop/…）
```

**示例：**

| 起点 | 交易所 | 掷骰 | 终态 | 行为 |
|------|--------|------|------|------|
| 1 | 3 | 5 | 6 | 先停 3 → 交易所流程 → 再前进 3 步到 6 → `LAND_EVENT@6` |
| 1 | 3 | 2 | 3 | 先停 3 → 交易所流程 → `remaining=0` → `LAND_EVENT@3` |
| 3（起点在交易所） | 3 | 4 | 7 | **不中断** → 一次走到 7 → `LAND_EVENT@7` |

**路径包含判定（`planMove`）：**

1. 若 `from === exchangeTileId` → **不包含**，直接走完全程（不触发交易所）
2. 否则对 `i = 1..steps`，若 `(from + i) % boardSize === exchangeTileId` → 包含，**第一次**命中即暂停，`remainingSteps = steps - i`

**要点：**

- 未确认进入 → **不**刷新股价
- 确认进入 → 才 `tickMarket`，再进入 `STOCK_TRADE`
- **起点在交易所** → 本步 **跳过** 全部交易所中断与确认，等同普通一次走完
- 拒绝进入与交易结束，**都要** `RESUME_MOVE`，不能停在交易所格不上路（除非 `remainingSteps === 0` 且终态就是交易所）
- `PASS_START` 按 **实际分段** 计算：去交易所一段、续行一段各自独立检测
- 同一次掷骰 **最多一次** 交易所中断

### 20.6.4 触发与确认（UI）

在 `STOCK_EXCHANGE_PROMPT` / `STOCK_TRADE` 期间，玩家 **视觉上位于交易所格**；地图 token 应显示在交易所，而非终态格。续行完成后 token 跳到 `finalDestination`。

### 20.6.5 交易 Rule（摘要）

| Command | 条件 | 效果 |
|---------|------|------|
| `BUY_STOCK` | 现金足够 | 扣款、增加/更新 `portfolio` 持仓与 **加权 avgCost** |
| `SELL_STOCK` | 持有足够份额 | 按 **当前 quote.price** 卖出、减少持仓 |
| `LEAVE_STOCK_EXCHANGE` | — | 离开交易界面，触发 `RESUME_MOVE` |

| Command | 条件 | 效果 |
|---------|------|------|
| `DECLINE_STOCK_EXCHANGE` | — | 不 tickMarket，触发 `RESUME_MOVE` |
| `RESUME_MOVE` | `moveResume !== null` | 续行至 `finalDestination`，清空 `moveResume`，进入 `LAND_EVENT` |

破产判定：卖出股票与现金一并计入偿付能力（由 `economyRule` / 破产 Rule 扩展）。

### 20.6.6 UI 展示要求（Presentation 层，非 Domain 字段）

进入 `STOCK_TRADE` 且已完成 `tickMarket` 后，对 **每只股票** 展示：

| 展示项 | 数据来源 |
|--------|----------|
| 名称 | `StockDefinition.name` |
| 当前价 | `StockQuote.price` |
| 涨跌比 | `StockQuote.changeRate`，**涨显示红色、跌显示绿色**（A 股习惯：红涨绿跌） |
| 购入价 | 当前玩家 `StockHolding.avgCost`；无持仓显示「—」 |
| 持有数量 | 当前玩家 `StockHolding.shares`；无持仓显示 `0` |

Domain 只存 `changeRate` 与 `avgCost`；颜色与格式化由 UI 负责。

## 20.7 Phase 扩展

```typescript
export const Phase = {
  // ... 现有
  STOCK_EXCHANGE_PROMPT: "STOCK_EXCHANGE_PROMPT",
  STOCK_TRADE: "STOCK_TRADE",
  SHOP: "SHOP",
  BLACK_MARKET: "BLACK_MARKET",
} as const;
```

### 20.7.1 合法 Command 矩阵（扩展）

| Phase | 合法 Command |
|-------|--------------|
| `WAIT_ROLL` | `ROLL_DICE`, `USE_ITEM` |
| `STOCK_EXCHANGE_PROMPT` | `ENTER_STOCK_EXCHANGE`, `DECLINE_STOCK_EXCHANGE` |
| `STOCK_TRADE` | `BUY_STOCK`, `SELL_STOCK`, `LEAVE_STOCK_EXCHANGE` |
| `SHOP` | `BUY_ITEM`, `LEAVE_SHOP` |
| `BLACK_MARKET` | `BUY_ITEM`, `LEAVE_BLACK_MARKET` |
| `PAY_RENT` | `PAY_RENT`（含免租卡自动消耗逻辑） |

### 20.7.2 扩展状态机（片段）

```mermaid
stateDiagram-v2
    WAIT_ROLL --> MOVING : ROLL_DICE
    WAIT_ROLL --> WAIT_ROLL : USE_ITEM

    MOVING --> STOCK_EXCHANGE_PROMPT : 路径含交易所（先停交易所格）
    MOVING --> LAND_EVENT : 路径不含交易所

    STOCK_EXCHANGE_PROMPT --> STOCK_TRADE : ENTER（tickMarket）
    STOCK_EXCHANGE_PROMPT --> MOVING : DECLINE → RESUME_MOVE

    STOCK_TRADE --> MOVING : LEAVE → RESUME_MOVE

    MOVING --> LAND_EVENT : 续行完成（终态格）

    LAND_EVENT --> SHOP : Shop 格
    LAND_EVENT --> BLACK_MARKET : BlackMarket 格
    LAND_EVENT --> BUY_DECISION : 无主地产
    LAND_EVENT --> PAY_RENT : 他人地产

    SHOP --> END_TURN : LEAVE
    BLACK_MARKET --> END_TURN : LEAVE
```

> `RESUME_MOVE` 将玩家从交易所格前进 `moveResume.remainingSteps` 至 `finalDestination`，随后进入 `LAND_EVENT`。若 `remainingSteps === 0`，直接在交易所格上进入 `LAND_EVENT`。

## 20.8 Command 清单（扩展）

| Command | 主要字段 | 说明 |
|---------|----------|------|
| `USE_ITEM` | `playerId`, `itemId`, `targetPlayerId?`, `targetItemId?` | 废弃卡仅需 `targetPlayerId`；夺取卡需两者 |
| `BUY_ITEM` | `playerId`, `itemId` | 商店/黑市通用 |
| `LEAVE_SHOP` | `playerId` | |
| `LEAVE_BLACK_MARKET` | `playerId` | |
| `ENTER_STOCK_EXCHANGE` | `playerId` | 触发 `tickMarket` |
| `DECLINE_STOCK_EXCHANGE` | `playerId` | 不刷新股价，触发 `RESUME_MOVE` |
| `BUY_STOCK` | `playerId`, `stockId`, `shares` | |
| `SELL_STOCK` | `playerId`, `stockId`, `shares` | |
| `LEAVE_STOCK_EXCHANGE` | `playerId` | 触发 `RESUME_MOVE` |
| `RESUME_MOVE` | `playerId` | 内部/自动：续行至终态格 → `LAND_EVENT` |

## 20.9 GameState 与实体关系（扩展）

```
GameState
├── market.quotes[].stockId ──> StockDefinition.id
├── players[].portfolio[].stockId ──> StockDefinition.id
├── players[].inventory[] ──> ItemDefinition.id
└── board.tiles[].type === StockExchange | Shop | BlackMarket
```

## 20.10 Invariants（扩展）

在 §18 基础上追加：

7. `portfolio` 中每条 `shares > 0`；`avgCost >= 0`
8. `market.quotes.length` 等于 `StockDefinition` 数量
9. `inventory` 中每个 `ItemId` 必须存在于静态 `ItemDefinition`
10. 免租仅在 `PAY_RENT` 时消耗，且一次租金最多消耗 **一张**
11. 废弃/夺取不得使目标 `inventory` 变为负长度
12. `moveResume !== null` 当且仅当处于 `STOCK_EXCHANGE_PROMPT` 或 `STOCK_TRADE`
13. 续行完成后 `moveResume` 必须为 `null`，且 `position === finalDestination`（或 `remainingSteps === 0` 时在交易所格）

## 20.11 实现顺序建议

1. Domain 类型 + `data/items.ts` / `stocks.ts` / `shop.ts`
2. `USE_ITEM` + 背包 + 免租与 `PAY_RENT` 联动
3. `SHOP` / `BLACK_MARKET` Phase + 购道具
4. 交易所路径检测 + `moveResume` + 中断/续行 + `tickMarket` + 买卖
5. UI 面板（行情红涨绿跌、购入价、持有量）
6. 依赖 M4 `getLegalCommands()` 统一驱动按钮可用性

## 20.12 已定参数（`data/config.ts`）

| 参数 | 值 | 说明 |
|------|-----|------|
| `market.stockCount` | `10` | `data/stocks.ts` 定义 10 只股票 |
| `market.tickRateMin` | `0.10` | 单次刷新最小涨跌幅度 10% |
| `market.tickRateMax` | `0.50` | 单次刷新最大涨跌幅度 50% |
| `shop.listings` | 3 种道具 | 免租 / 废弃 / 夺取，固定价目表 |
| `blackMarket.listingCountMin` | `3` | 每次进入随机货表最少条目 |
| `blackMarket.listingCountMax` | `5` | 每次进入随机货表最多条目 |
| `blackMarket.allowDuplicates` | `true` | 同种道具可重复出现 |

股价 **仅在确认进入交易所时** 刷新；未进入不影响 `MarketState`。
