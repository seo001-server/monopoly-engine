# Advanced Features

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Draft

---

# 1. 文档目的

本文档描述 **尚未实现但会约束今日架构** 的高级能力。

原则：

```
Today's Architecture

must not block

Tomorrow's Features
```

以下每一项都已在 `01-project-overview.md` 的设计目标中有伏笔（Deterministic、Immutable、Command Driven）。本文档说明 **如何落地** 以及 **现在必须预留什么**。

---

# 2. 功能矩阵

| 功能 | 优先级 | 依赖的设计支柱 | 预计阶段 |
|------|--------|----------------|----------|
| Deterministic Random | P0 | RandomService + seed | v0.6 |
| 日志系统 | P0 | Logger + GameLogEntry | v0.6 |
| Replay | P1 | Command 序列化 | v0.7 |
| 存档 | P1 | GameState 序列化 | v0.7 |
| Undo/Redo | P1 | State 历史栈 | v0.8 |
| AI | P1 | getLegalCommands | v0.8 |
| 网络同步 | P2 | version + Command | v1.0 |
| 插件 | P2 | HandlerRegistry 扩展 | v1.0 |
| Mod | P2 | data/ 热加载 | v1.1 |
| 地图编辑器 | P3 | Board JSON Schema | v1.2 |

---

# 3. AI

## 3.1 目标

- 单机人机对战
- 批量模拟平衡性
- 未来：AI 教练、难度分级

## 3.2 架构约束（今日必须遵守）

1. **Engine 不含 AI 逻辑**

   AI 是 Client，位于 `src/features/ai/` 或 `src/simulator/`。

2. **AI 只能 dispatch Command**

   禁止 `engine.cheatGiveMoney()`。

3. **必须暴露 getLegalCommands()**

   ```typescript
   interface GameEngine {
     getLegalCommands(): Command[];
   }
   ```

   合法性由 Phase + Rule 决定，AI 不重复实现规则。

4. **isAI 字段仅作提示**

   Engine 不自动替 AI 行动；Simulator 循环负责。

## 3.3 AI 决策流程

```
┌─────────────┐
│  GameState  │
└──────┬──────┘
       │
       ▼
┌─────────────┐     legalCommands[]
│  AI Agent   │◄──── getLegalCommands()
└──────┬──────┘
       │ pick one
       ▼
┌─────────────┐
│  dispatch   │
└─────────────┘
```

## 3.4 策略接口

```typescript
export interface AIAgent {
  readonly name: string;
  decide(state: GameState, options: readonly Command[]): Command;
}
```

内置实现：

- `RandomAI`
- `GreedyAI`（能买就买）
- `HeuristicAI`（垄断优先、现金缓冲）

## 3.5 AIThinking UI

React 组件 `AIThinking` 订阅：

- `phase`
- 当前 `isAI` 玩家

在 AI `decide` 期间显示动画；**不** 阻塞 Engine（async 在 UI 层 setTimeout）。

## 3.6 今日预留

- `Player.isAI` 已在 Domain
- `features/ai/` 目录已建
- 不要在 Handler 写 `if (player.isAI) autoBuy()`

---

# 4. 存档（Save / Load）

## 4.1 目标

- 保存中途对局，下次继续
- 支持多个存档位
- 跨平台（Browser localStorage、Node 文件）

## 4.2 序列化格式

```typescript
export interface SerializedGame {
  readonly formatVersion: "1.0";
  readonly savedAt: number;
  readonly state: GameState;
  /** 可选：保留 Command 历史用于 Undo */
  readonly commandHistory?: readonly Command[];
}
```

`GameState` 必须 **完全 JSON-safe**：

- 无 Map、Set、Date、Function
- 所有字段可 `JSON.parse(JSON.stringify())`

## 4.3 Save 流程

```
engine.serialize()

→ JSON.stringify

→ localStorage / file / cloud
```

## 4.4 Load 流程

```
JSON.parse

→ validate schema（zod 或 hand-written）

→ createGameEngine.fromState(state)

→ UI subscribe
```

## 4.5 版本迁移

`formatVersion` 变更时提供 `migrations/1.0-to-1.1.ts`。

Domain 字段只增不删；删字段走 major version。

## 4.6 今日预留

- `GameState.version` 单调递增
- `GameState.id` 唯一
- `GameState.seed` 保留（Load 后继续 Deterministic）
- 不在 State 存 React ref 或闭包

---

# 5. Replay

## 5.1 与存档的区别

| | 存档 | Replay |
|---|------|--------|
| 目的 | 从中途继续玩 | 回放或验证 |
| 内容 | 完整 State | initialState + commands[] |
| 体积 | 较大 | 较小 |
| 可交互 | 是 | 否（观赏模式） |

## 5.2 Replay 文件结构

```typescript
export interface ReplayFile {
  readonly replayVersion: "1.0";
  readonly engineVersion: string;
  readonly initialState: GameState;
  readonly commands: readonly Command[];
  readonly events?: readonly GameEvent[];
}
```

## 5.3 录制

```typescript
class ReplayRecorder {
  private commands: Command[] = [];

  wrap(engine: GameEngine): GameEngine {
    return {
      ...engine,
      dispatch: (cmd) => {
        this.commands.push(cmd);
        engine.dispatch(cmd);
      },
    };
  }

  export(): ReplayFile { /* ... */ }
}
```

## 5.4 播放

```typescript
function playReplay(file: ReplayFile, speed = 1): void {
  const engine = createGameEngineFromState(file.initialState);
  for (const cmd of file.commands) {
    await delay(500 / speed);
    engine.dispatch(cmd);
  }
}
```

## 5.5 验证模式

竞技 / 调试：

```
replayA = reSimulate(file)
assert deepEqual(replayA.finalState, file.expectedFinalState)
```

依赖 Deterministic Random。

## 5.6 今日预留

- Command 必须是 plain object
- CommandType 字符串稳定（改名 = breaking change）
- 不在 Command 里放 callback

---

# 6. Undo / Redo

## 6.1 目标

- 本地调试：撤销误操作
- 地图编辑器：撤销放置
- 未来：悔棋模式（需全员同意）

## 6.2 方案 A：State 快照栈（推荐首版）

```typescript
interface HistoryStack {
  past: GameState[];
  present: GameState;
  future: GameState[];
}
```

```
undo:

  if past empty: return

  future.push(present)

  present = past.pop()

redo:

  对称
```

每次 `dispatch` 成功前：

```
past.push(present)

present = newState

future.clear()
```

## 6.3 方案 B：反向 Command（远期）

```
undo(BUY_LAND) → SELL_PROPERTY 反向 Command
```

需要为每个 Command 定义 inverse，工作量大，v1 不做。

## 6.4 内存控制

```
MAX_HISTORY = 100

或每 N 步做 checkpoint + 只保留 Command
```

## 6.5 与 Replay 关系

Undo 栈是 **内存态**；Replay 是 **持久态**。

可从 `past[0]` + `commandHistory` 导出 Replay。

## 6.6 今日预留

- Immutable State（快照 = 引用存储，配合 structural sharing 可考虑 immer，首版 deep copy 即可）
- Engine 不内置 Undo；`HistoryEngine` wrapper 包装 `dispatch`

---

# 7. 插件（Plugin）

## 7.1 目标

在不 fork 主仓库的情况下：

- 新增格子类型
- 新增 Command / Handler
- 新增胜利条件
- 新增 AI 策略

## 7.2 插件接口

```typescript
export interface EnginePlugin {
  readonly name: string;
  readonly version: string;

  registerHandlers(registry: HandlerRegistry): void;
  registerRules?(rules: RuleRegistry): void;
  extendTileTypes?(): Record<string, TileTypeDefinition>;
}
```

## 7.3 加载

```typescript
createGameEngine({
  plugins: [jailPlugin, auctionPlugin],
});
```

`registerHandlers` 在核心 Handler 之后调用；冲突时 plugin 可 override（显式 opt-in）。

## 7.4 约束

- Plugin **不得** 修改核心源码
- Plugin 通过公开 Registry API 注册
- Plugin 的 CommandType 使用命名空间：`auction:BID`

## 7.5 今日预留

- `HandlerRegistry.register` 已存在
- CommandType 用 string union，可扩展
- 避免 switch default 吞掉未知 Command

---

# 8. 地图编辑器

## 8.1 目标

可视化编辑 Board，导出 JSON，Engine 加载自定义地图。

## 8.2 Board Schema

```typescript
export interface BoardTemplate {
  readonly schemaVersion: "1.0";
  readonly name: string;
  readonly tiles: readonly TileTemplate[];
}

export interface TileTemplate {
  readonly id: number;
  readonly name: string;
  readonly type: TileType;
  readonly property?: { price: number; baseRent: number; group: string };
}
```

## 8.3 编辑器架构

```
MapEditor (React)

↓ 编辑 BoardTemplate

↓ export JSON

data/custom/my-map.json

↓ createGameState({ board: loadBoard(json) })

Engine
```

编辑器 **不** 运行完整 Engine 逻辑；可选「试玩」模式嵌入 Engine。

## 8.4 校验

- Tile id 连续 0..n-1
- 至少 1 个 Start
- Land 必有 price
- group 颜色合法

## 8.5 今日预留

- Board 与 GameState 分离（Static Template → 运行时 Board）
- `data/board.ts` 改为导出 `BoardTemplate`
- Tile 字段与 Schema 一致

---

# 9. Mod

## 9.1 与 Plugin 的区别

| | Plugin | Mod |
|---|--------|-----|
| 形式 | TypeScript 模块 | 数据包（JSON + 资产） |
| 能力 | 改逻辑 | 改地图、卡池、数值 |
| 用户 | 开发者 | 玩家 |

## 9.2 Mod 包结构

```
my-mod/
  mod.json          # 元数据
  board.json        # 可选：替换棋盘
  cards.json        # 可选：替换卡池
  config.json       # 可选：起始金钱、工资
  assets/           # 可选：UI 皮肤（仅 Presentation）
```

## 9.3 加载流程

```
loadMod(path)

→ parse mod.json

→ merge config with defaults

→ createGameState({ board, cards, config })
```

## 9.4 沙箱

Mod 仅允许改 **data 层**；不能注入可执行代码（首版）。

远期：WASM Plugin 沙箱。

## 9.5 今日预留

- 游戏数值进 `data/config.ts`，不散落在 Handler
- 卡牌、地图纯 declarative

---

# 10. 网络同步（Network Sync）

## 10.1 目标

- 多人联机大富翁
- 权威服务器（Dedicated Server）
- 客户端预测（可选，远期）

## 10.2 同步模型：Lockstep + Command

```
Server 持有 authoritative GameEngine

Client A ──command──> Server ──broadcast──> All Clients

Each client:

  receive command

  engine.dispatch(command)

  assert state.version === server.version
```

## 10.3 为什么不用 State Sync

State 体积大；Command 体积小。

Deterministic 保证：相同 initialState + 相同 command 流 → 相同 finalState。

## 10.4 消息格式

```typescript
interface NetMessage {
  type: "COMMAND" | "FULL_STATE" | "SYNC_REQUEST";
  version: number;
  payload: Command | GameState;
}
```

Desync 时：

```
client.requestFullState()

server.send FULL_STATE

client.hardReset(state)
```

## 10.5 回合权

只有 `currentPlayerId` 对应客户端可发 **阶段 Command**。

Server 校验 Phase + playerId。

## 10.6 今日预留

- `GameState.version` 用于比对
- Command 可 JSON 序列化
- Engine 无 Browser API（可跑在 Node Server）
- 不在 State 存 socket id

---

# 11. Deterministic Random

## 11.1 目标

```
seed = 42

Machine A 模拟 1000 局

Machine B 模拟 1000 局

→ 比特级相同结果
```

Replay、Sync、AI Benchmark 的前提。

## 11.2 实现

```typescript
export class SeededRandom implements RandomService {
  constructor(private seed: number) {}

  nextInt(min: number, max: number): number {
    this.seed = mulberry32(this.seed);
    return min + (this.seed % (max - min + 1));
  }
}
```

禁止使用 `Math.random()` in Engine。

## 11.3 Random 消费点清单

| 场景 | 调用方 |
|------|--------|
| 掷骰 | diceRule |
| 洗牌 | createGameState |
| 抽 Chance | cardRule |
| AI 随机 | AI Agent（使用独立 AI seed 或 consume engine random） |

## 11.4 AI 随机隔离

建议：

```
gameSeed  →  只用于游戏规则

aiSeed    →  只用于 AI 决策
```

避免 AI 算法变化影响游戏随机序列。

## 11.5 今日预留

- `GameContext.random` 已定义
- `GameState.seed` 写入 Domain 文档
- 替换 `RandomServiceImpl` 为 `SeededRandom`

---

# 12. 日志系统

## 12.1 三层日志

| 层 | 内容 | 消费者 |
|----|------|--------|
| Engine Log | Command trace、Phase 转换 | 开发者 |
| Game Log | 购地、收租、破产 | UI TransactionLog |
| Analytics | 聚合事件 | 未来后台 |

## 12.2 Logger 接口

见 `03-engine-architecture.md` Service 章节。

## 12.3 GameLogEntry

Domain 中的 `logs: GameLogEntry[]`：

```typescript
{
  version: 42,
  timestamp: 1710000000,
  type: "PROPERTY_BOUGHT",
  payload: { playerId: 1, tileId: 3, price: 500 }
}
```

UI 渲染：

```
[Round 5] Player 购买了 北京，花费 $500
```

## 12.4 Command Trace（Debug）

开发模式每次 dispatch：

```
[DEBUG] v41 ROLL_DICE → v42
[DEBUG]   └ MOVE_PLAYER { playerId: 1, steps: 7 }
[DEBUG]   └ LAND_EVENT { tileId: 12 }
```

由 `Logger.debug` 输出，生产关闭。

## 12.5 持久化

- 存档含 `logs`
- Replay 可选含 `logs` 或从 Command 重算

## 12.6 今日预留

- `createGameState` 中 `logs: []` 已存在
- 逐步从 `string[]` 迁移到 `GameLogEntry[]`
- Handler 统一通过 `logRule.append` 写日志

---

# 13. 横切：Schema 与校验

高级功能共享 **Schema 层**：

```
schemas/
  GameState.schema.ts
  Command.schema.ts
  Replay.schema.ts
  BoardTemplate.schema.ts
```

用途：

- 存档 Load 校验
- 网络消息校验
- 地图编辑器导出校验

推荐 zod；Engine core 不依赖 zod，校验在 Application 边界。

---

# 14. 功能依赖图

```mermaid
flowchart TB
    DR[Deterministic Random]
    IM[Immutable State]
    CD[Command Driven]

    DR --> RP[Replay]
    DR --> NS[Network Sync]
    DR --> BM[AI Benchmark]

    IM --> UN[Undo/Redo]
    IM --> SV[Save/Load]

    CD --> RP
    CD --> NS
    CD --> PL[Plugin]

    SV --> RP

    BT[Board Template] --> ME[Map Editor]
    BT --> MD[Mod]

    LG[Logger] --> SV
    LG --> RP
```

---

# 15. 今日架构检查清单

在合并任何 PR 前，自问：

- [ ] 新增 State 字段是否 JSON-safe？
- [ ] 新增行为是否通过 Command？
- [ ] Rule 是否纯函数、无 Math.random？
- [ ] 是否写入了 GameLogEntry 而非 console.log？
- [ ] CommandType 是否稳定字符串？
- [ ] 是否破坏 Phase 状态机？
- [ ] UI 是否只读 State、只发 Command？

全部 yes，才不与未来功能冲突。

---

# 16. 总结

高级功能不是「以后再加的补丁」，而是 Core 设计目标的延伸：

| 设计目标 | 启用的功能 |
|----------|------------|
| Deterministic | Replay、Sync、Benchmark |
| Immutable | Undo、Save、AI 搜索 |
| Command Driven | Replay、Network、Plugin |
| Engine Independent | Server、CLI、Simulator |

今日写下的每一行 Handler、每一个 State 字段，都在为这张表服务。

实现顺序建议：**Deterministic Random → 结构化日志 → Replay → 存档 → AI → 其余**。
