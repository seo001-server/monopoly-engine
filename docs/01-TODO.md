# Monopoly Engine — 达标任务清单

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Living Document

---

# 0. 说明

本文档跟踪项目距 **完全达标** 还差什么。

**基准文档：**

- `01-project-overview.md` — 主验收标准
- `02-domain-model.md` — 数据模型
- `03-engine-architecture.md` — 运行时架构
- `04-advanced-features.md` — 高级能力
- `05-development-guide.md` — 工程规范

**状态图例：**

| 符号 | 含义 |
|------|------|
| √ | 已完成 |
| - | 部分完成 |
| x | 未开始 / 未完成 |

**当前里程碑：** M6（P2 AI + Simulator + Benchmark）— 已完成

**下一里程碑：** M8（扩展玩法）或 M7（P3 远期扩展，按需）

---

# 1. 里程碑总览

| 里程碑 | 范围 | 状态 |
|--------|------|------|
| M0 | 掷骰 → 移动 → 购地/收租 | √ |
| M1 | P0 架构债务 | √ |
| M2 | P1 核心规则（棋盘/起点/胜利） | √ |
| M3 | P1 完整规则（卡牌/监狱/doubles） | √ |
| M4 | P1.5 架构补全（Event/API） | √ |
| M5 | P2 UI + 工程规范 + 存档/Replay | √ |
| M6 | P2 AI + Simulator + Benchmark | √ |
| M7 | P3 分包 / 网络 / Mod / 编辑器 | x |
| M8 | 扩展玩法（股市 / 道具 / 商店 / 黑市） | x |

---

# 2. P0 — 架构债务

> 不做会阻碍 Replay、AI、网络、独立发包。

| # | 任务 | 对应文档 | 验收标准 | 状态 |
|---|------|----------|----------|------|
| P0-1 | **Domain 与代码对齐** | 02 §4–§14 | `engine/domain/` 与 02 一致；无 `models/` 残留 | √ |
| P0-2 | **补齐 GameContext DI** | 01 §6-8、03 §9 | 注入 `Logger`、`Clock`；Engine 内无 `console.log` | √ |
| P0-3 | **移除非确定性随机** | 01 Goal 2 | 运行时只用 `SeededRandom`；删除或隔离 `RandomServiceImpl` | √ |
| P0-4 | **Phase 状态机完整化** | 02 §11、03 §10 | Phase 枚举 + `phaseGuard` 与 02 状态图一致 | √ |
| P0-5 | **Invariant 断言** | 02 §18 | dev 模式校验 ownerId ↔ ownedTileIds、version 递增等 | √ |
| P0-6 | **结构化日志** | 02 §15、04 §12 | `logs` 改为 `GameLogEntry[]`；Handler 统一写日志 | √ |
| P0-7 | **修复/清理死代码** | 05 §3 | 空 `features/`、空 `constants/` 处理完毕；无悬空引用 | √ |

**P0 完成标志：** Engine 无 UI 跑完「有胜负」的一局；State 可 `JSON.stringify` 存档。

---

# 3. P1 — 核心目标补齐

> 01 文档定义的「真正 Engine」。

| # | 任务 | 对应文档 | 验收标准 | 状态 |
|---|------|----------|----------|------|
| P1-1 | **标准棋盘（132 格）** | 02 §5、§5.5 | 大陆地图量级；含机场/交易所/商店/黑市等 | √ |
| P1-2 | **过起点领工资** | 03 §11 | `PASS_START` Command + Handler + Rule | √ |
| P1-3 | **Tax 格** | 02 §6 | 落地扣税 → `END_TURN` | √ |
| P1-4 | **Chance / Community 卡牌** | 02 §13 | `CardPools` + `DRAW_CARD` / `RESOLVE_CARD` | √ |
| P1-5 | **监狱机制** | 02 §8 | GoToJail / Jail 格 + `jailTurns` | √ |
| P1-6 | **建房 / 抵押 / 拆房** | 01 Goal 4 | `BUILD_HOUSE`、`MORTGAGE` + Bank 库存 | √ |
| P1-7 | **垄断加成租金** | 02 §7 | `calcRent` 考虑同色垄断、房屋等级 | √ |
| P1-8 | **破产与胜利** | 02 §14 | 破产检测 + `Victory` + `GAME_OVER` + 排名 | √ |
| P1-9 | **Doubles 规则** | 02 §12 | 连掷 / 三次 doubles 送监狱 | √ |
| P1-10 | **Command 补全** | 01 Goal 4 | 文档列举 Command 全部有 Handler | √ |
| P1-11 | **独立 CLI 入口** | 01 Goal 1 | 可 `npm run play` 或 npm bin 跑完整局 | √ |
| P1-12 | **测试覆盖 Rule 层** | 01 §6-6、05 §6 | `rules/` 高覆盖；含 E2E 一整局 | √ |

**P1 完成标志：** 接近标准大富翁规则；CLI 可跑到有人获胜。

### P1-10 子项明细

| Command | 状态 |
|---------|------|
| `ROLL_DICE` | √ |
| `MOVE_PLAYER` | √ |
| `LAND_EVENT` | √ |
| `BUY_LAND` | √ |
| `DECLINE_BUY` | √ |
| `PAY_RENT` | √ |
| `NEXT_TURN` | √ |
| `PASS_START` | √ |
| `SELL_PROPERTY` | √ |
| `BUILD_HOUSE` | √ |
| `SELL_HOUSE` | √ |
| `MORTGAGE` | √ |
| `PAY_JAIL_FINE` | √ |
| `DRAW_CARD` | √（合并入 RESOLVE_CARD） |
| `RESOLVE_CARD` | √ |
| `SURRENDER` | √ |

---

# 4. P1.5 — 架构补全

> 01 架构图与 03 文档剩余部分。

| # | 任务 | 对应文档 | 验收标准 | 状态 |
|---|------|----------|----------|------|
| P1.5-1 | **Event 层** | 01 §6-4、03 §8 | `GameEvent` + dispatch 后 emit | √ |
| P1.5-2 | **getLegalCommands()** | 03 §13、04 §3 | AI/UI 可查询当前合法 Command | √ |
| P1.5-3 | **Engine 扩展 API** | 03 §4.2 | `serialize()` / `replay()` 接口（可先 stub） | √ |
| P1.5-4 | **InvalidCommand 策略** | 03 §15 | 生产 warn 保持 state；测试 throw | √ |
| P1.5-5 | **删除 Reducer 遗留** | 03 §7.5 | 运行时无 `gameReducer`；`reducers/` 已移除 | √ |

---

# 5. P2 — Presentation 与工程规范

| # | 任务 | 对应文档 | 验收标准 | 状态 |
|---|------|----------|----------|------|
| P2-1 | **features/ UI 组件** | 01 §5、05 §3.5 | Board、DicePanel、BuyDialog 等接 Engine | √ |
| P2-2 | **hooks 桥接** | 05 §3 | `useGameEngine()` + `useGameState()` + `useGameSession()` | √ |
| P2-3 | **目录规范化** | 05 §3 | `Game.tsx` 迁入 `features/` 或 `ui/` | - |
| P2-4 | **constants / config** | 05 §3 | 起始金钱、工资等进 `data/config.ts` | √ |
| P2-5 | **README 重写** | 05 §11 | 愿景、架构、命令、文档索引 | √ |
| P2-6 | **ADR 初稿** | 05 §8 | `docs/adr/` 0001–0003 | √ |
| P2-7 | **CI 流水线** | 05 §6.7 | PR 上 lint + test + build | √ |
| P2-8 | **CHANGELOG** | 05 §10 | 按 SemVer 维护 | √ |

### P2-1 子项明细

| 组件 | 状态 |
|------|------|
| `features/board/Board.tsx` | √ |
| `features/board/Tile.tsx` | √ |
| `features/dice/DicePanel.tsx` | √ |
| `features/dice/RollButton.tsx` | √ |
| `features/land/BuyDialog.tsx` | √ |
| `features/land/LandCard.tsx` | √ |
| `features/player/PlayerInfo.tsx` | √ |
| `features/player/PlayerToken.tsx` | √ |
| `features/economy/MoneyPanel.tsx` | √ |
| `features/economy/TransactionLog.tsx` | √ |
| `features/ai/AIStatus.tsx` | √ |
| `features/ai/AIThinking.tsx` | √ |
| `features/game/GameControls.tsx`（存档/Replay） | √ |
| `features/game/GamePage.tsx` | √ |
| `features/player/PlayerPanel.tsx` | -（已移除，HUD 取代） |

### P2-3 子项明细

| 项 | 状态 |
|----|------|
| `src/Game.tsx` 作为唯一 Presentation 页面 | √ |
| `src/app/App.tsx` 入口正确 | √ |
| `src/main.tsx` 路径正确 | √ |
| 独立 `ui/` 或 `features/` 包结构 | x |

---

# 6. P2 — 高级能力

| # | 任务 | 对应文档 | 依赖 | 验收标准 | 状态 |
|---|------|----------|------|----------|------|
| P2-A1 | **存档 Save/Load** | 04 §4 | P0-1, P0-6 | `serialize()` → JSON → 恢复继续 | √ |
| P2-A2 | **Replay 录制/回放** | 04 §5 | P0-3 | initialState + commands[] 比特级复现 | √ |
| P2-A3 | **Undo/Redo** | 04 §6 | P0-1 | `HistoryEngine` wrapper | x |
| P2-A4 | **AI 基础** | 04 §3 | P1.5-2 | `RandomAI` + `GreedyAI` | √ |
| P2-A5 | **AI Simulator 批量** | 03 §13 | P2-A4 | `scripts/simulate-games.ts` | √ |
| P2-A6 | **Benchmark** | 05 §7 | P1-11 | dispatch 10 万次基准 | √ |

---

# 7. P3 — 远期扩展

| # | 任务 | 对应文档 | 说明 | 状态 |
|---|------|----------|------|------|
| P3-1 | **npm 分包发布** | 01 §5 | `@monopoly/engine` + `@monopoly/react-ui` | x |
| P3-2 | **插件系统** | 04 §7 | `EnginePlugin` + 命名空间 Command | x |
| P3-3 | **Mod 加载** | 04 §9 | JSON 地图/卡池/数值包 | x |
| P3-4 | **地图编辑器** | 04 §8 | Board JSON Schema + 可视化 | x |
| P3-5 | **网络同步** | 04 §10 | Lockstep Command + version 校验 | x |
| P3-6 | **Dedicated Server** | 01 §1 | Node 权威 Server | x |
| P3-7 | **Vue / Electron Client** | 01 §1 | 第二 Client 验证 Engine 独立 | x |

---

# 8. M8 — 扩展玩法（股市 / 道具 / 商店 / 黑市）

> 产品规格见 `02-domain-model.md` **§20**。依赖 **M4**（至少 P1.5-2 `getLegalCommands()`）。

## 8.0 已定产品参数

| 参数 | 值 |
|------|-----|
| 默认地图格数 | **132**（大陆）；可选 100 台北 / 120 台湾 |
| 分散起点 | 4 人均匀分布（0、33、66、99） |
| 机场 | 6 个；落地自选飞往其他机场；**固定收费 $100** |
| 最少玩家 | **4 人** |
| 道具 MVP | 免租卡、废弃卡、夺取卡（见 §20.3.2） |
| 背包上限 | 无 |
| 道具使用时机 | 仅 `WAIT_ROLL`（免租为被动） |
| 商店售卖 | 全部 3 种道具卡，固定价目表 |
| 黑市售卖 | 全部 3 种道具卡；**每次进入** 随机刷新 **3～5** 张（**可重复**） |
| 股票数量 | **10** 只 |
| 股价刷新 | 确认进入交易所时；每股涨跌幅度 **10%～50%** 随机（方向随机） |
| 交易所触发 | 移动路径**进入**交易所格时中断；**起点在交易所不触发** |
| 股市 UI | 红涨绿跌；展示涨跌比、购入均价、持有数量 |

## 8.1 Engine 任务

| # | 任务 | 对应文档 | 验收标准 | 依赖 | 状态 |
|---|------|----------|----------|------|------|
| M8-1 | **Domain 扩展** | 02 §20 | `Item`/`Market`/`MoveResume`/`portfolio`/`inventory` 类型与 Invariants | P1.5-2 | x |
| M8-2 | **静态数据** | 02 §20 | `data/items.ts`（3 道具）、`data/stocks.ts`（10 股）、`data/shop.ts`、`data/blackMarket.ts`、`config` 波动参数 | M8-1 | x |
| M8-3 | **棋盘格型** | 02 §20.2、§5.5 | 132 格大陆地图；`Airport`/`StockExchange`/`Shop`/`BlackMarket` 已放置 | √ |
| M8-3b | **机场飞行** | 02 §5.7 | `AIRPORT_SELECT` + `FLY_TO_AIRPORT` + UI | √ |
| M8-4 | **道具背包 + USE_ITEM** | 02 §20.3 | `WAIT_ROLL` 使用废弃/夺取；废弃随机、夺取指定 itemId | M8-2 | x |
| M8-5 | **免租联动** | 02 §20.3 | 持有免租卡时 `PAY_RENT` 自动跳过并消耗一张 | M8-4 | x |
| M8-6 | **商店** | 02 §20.4 | 踩 Shop 格 → `SHOP` Phase；固定 catalog 购买三种道具 | M8-4 | x |
| M8-7 | **黑市** | 02 §20.5 | 踩 BlackMarket 格 → 随机 3～5 张 listing（可重复）→ 购买 | M8-4 | x |
| M8-8 | **移动中断 planMove** | 02 §20.6.3 | 路径含交易所 → 停交易所 + `moveResume`；起点在交易所则跳过 | M8-3 | x |
| M8-9 | **股市交易** | 02 §20.6 | `ENTER` 刷新股价（10%～50%）；买卖/持仓/avgCost；`RESUME_MOVE` 续行 | M8-8, M8-2 | x |
| M8-10 | **Phase/Command 注册** | 02 §20.7–§20.8 | 新 Phase + Handler + `phaseGuard` + `getLegalCommands()` | M8-4–M8-9 | x |
| M8-11 | **Rule/Handler 测试** | 05 §6 | 道具/商店/黑市/股市/planMove 核心路径有测试 | M8-10 | x |

**M8 Engine 完成标志：** CLI 或测试可跑通「购道具 → 用道具 → 逛商店/黑市 → 经交易所买卖股票 → 续行落地」全流程。

### M8-8 / M8-9 子项明细

| Command | 状态 |
|---------|------|
| `USE_ITEM` | x |
| `BUY_ITEM` | x |
| `LEAVE_SHOP` | x |
| `LEAVE_BLACK_MARKET` | x |
| `ENTER_STOCK_EXCHANGE` | x |
| `DECLINE_STOCK_EXCHANGE` | x |
| `BUY_STOCK` | x |
| `SELL_STOCK` | x |
| `LEAVE_STOCK_EXCHANGE` | x |
| `RESUME_MOVE` | x |

## 8.2 UI 任务

| # | 任务 | 验收标准 | 状态 |
|---|------|----------|------|
| M8-U1 | **背包 / 使用道具** | `WAIT_ROLL` 展示背包；废弃选玩家；夺取选玩家+道具 | x |
| M8-U2 | **商店面板** | 踩 Shop 格弹出；展示 3 种道具与价格 | x |
| M8-U3 | **黑市面板** | 踩 BlackMarket 弹出；展示本次随机 3～5 张（可重复） | x |
| M8-U4 | **交易所确认** | 中断时弹「是否进入」；拒绝/确认分支 | x |
| M8-U5 | **交易所交易页** | 10 只股票；红涨绿跌；涨跌比、购入价、持有量；买卖 | x |
| M8-U6 | **地图 token** | 交易所流程中 token 在交易所格；续行后跳终态 | x |

**M8 完成标志：** React Client 可完整体验四项扩展；同 seed Replay 结果一致。

---

# 9. 01 设计目标对照

| 目标 | 说明 | 状态 |
|------|------|------|
| Goal 1 Engine Independent | Engine 无 UI 依赖；CLI 可运行 | √ |
| Goal 2 Deterministic | 同 seed 同结果 | √ |
| Goal 3 Immutable State | 不可变 State 更新 | √ |
| Goal 4 Command Driven | 一切经 `dispatch(command)` | √ |
| Goal 5 Rule Based | Handler 编排 + Rule 计算 | √ |

---

# 10. 01 核心原则对照

| # | 原则 | 状态 |
|---|------|------|
| 1 | Engine First | √ |
| 2 | Domain First | √ |
| 3 | Immutable First | √ |
| 4 | Event Driven | √ |
| 5 | Command Driven | √ |
| 6 | Test First | - |
| 7 | Pure Function (Rule) | √ |
| 8 | Dependency Injection | √ |
| 9 | Single Responsibility | √ |
| 10 | Open for Extension | √ |

---

# 11. 01 架构六层对照

| 层 | 职责 | 状态 |
|----|------|------|
| Presentation | React / CLI / features UI | √ |
| Application | GameEngine 生命周期 | √ |
| Command Bus | Queue + Registry + Dispatcher | √ |
| Handler | 业务流程编排 | √ |
| Rule | 纯函数计算 | √ |
| Domain | 数据模型 | √ |

---

# 12. 01 愿景能力对照

| 能力 | 状态 |
|------|------|
| React Client | √ |
| CLI | √ |
| 自动测试 | √ |
| AI | √ |
| Replay | √ |
| Dedicated Server | x |
| Vue / Electron | x |

---

# 13. 推荐实施顺序

```
M0 ✅  掷骰 → 移动 → 购地/收租
 ↓
M1 ✅  P0-1 → P0-2 → P0-3 → P0-4 → P0-5 → P0-6 → P0-7
 ↓
M2 ✅  P1-1 → P1-2 → P1-8 → P1-10 → P1-11 → P1-12（棋盘 + 起点 + 胜利 + Commands + CLI + 测试）
 ↓
M3     P1-3 → P1-4 → P1-5 → P1-6 → P1-7 → P1-9
 ↓
M4 ✅  P1.5-1 → P1.5-2 → P1.5-3 → P1.5-4
 ↓
M5 ✅  P2-1 → P2-5 → P2-7 → P2-A1 → P2-A2
 ↓
M6 ✅  P2-A4 → P2-A5 → P2-A6
 ↓
M8     M8-1 → M8-11（扩展玩法，见 §8）→ M8-U1 → M8-U6
 ↓
M7     P3-*（按需）
```

---

# 14. 工作量粗估

| 里程碑 | 任务数 | 粗估（1 人） |
|--------|--------|--------------|
| M1 P0 | 7 | 3–5 天 |
| M2–M3 P1 | 12 | 2–3 周 |
| M4 P1.5 | 5 | 3–5 天 |
| M5 P2 | 12 | 2–3 周 |
| M6 | 3 | 1 周 |
| M8 | 17 | 2–3 周 |
| M7 P3 | 7 | 按需 |

---

# 15. 维护约定

1. 完成一项任务后，更新本文档对应 **状态** 列。
2. Domain 变更时同步更新 `02-domain-model.md`。
3. 架构决策写入 `docs/adr/`。
4. 每完成一个里程碑，更新 §1 里程碑总览表。

**最后更新：** 2026-07-02（M6 全部完成：RandomAI/GreedyAI、simulate-games 批量模拟、benchmark-dispatch 10 万次基准）
