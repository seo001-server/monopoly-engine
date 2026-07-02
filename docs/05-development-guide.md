# Development Guide

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Draft

---

# 1. 文档目的

本文档定义 Monopoly Engine 的 **工程规范**。

所有贡献者——包括人类与 AI Agent——在写代码、提 PR、发版前必须遵循本文档。

目标：

- 代码风格一致
- 目录职责清晰
- 审查有章可循
- 发布可预测

---

# 2. Coding Style

## 2.1 语言与工具

| 项 | 规范 |
|----|------|
| 语言 | TypeScript 6.x，strict mode |
| 运行时 | Node 20+ / 现代浏览器 |
| Linter | oxlint（`npm run lint`） |
| 格式化 | 见 `.editorconfig` |
| 路径别名 | `@/` → `src/` |

## 2.2 命名约定

| 类型 | 风格 | 示例 |
|------|------|------|
| 接口 | PascalCase | `GameState`, `RandomService` |
| 类型别名 | PascalCase | `Command`, `Phase` |
| 类 | PascalCase | `GameEngineImpl` |
| 函数 / 变量 | camelCase | `createGameState`, `nextPlayer` |
| 常量对象 | PascalCase 或 UPPER_SNAKE | `CommandType`, `Phase` |
| 文件名 | PascalCase（类）或 camelCase（函数模块） | `RollDiceHandler.ts`, `dice.ts` |
| 枚举值 | PascalCase 字符串 | `"WAIT_ROLL"` |

## 2.3 TypeScript 规范

**必须**：

- 启用 `strict: true`
- 禁止 `any`（用 `unknown` + 窄化）
- 导出类型用 `export type`（`verbatimModuleSyntax`）
- Domain 字段全部 `readonly`
- 优先 `interface` 描述对象；Union 用 `type`

**禁止**：

- `@ts-ignore`（除非 linked issue 说明）
- 非空断言 `!` 泛滥（用 invariant 或 early return）
- 默认导出（`export default`）在 Engine 层；React 页面组件除外

## 2.4 函数规范

- Rule 必须是 **纯函数**
- Handler 方法名统一 `execute`
- 工厂函数：`createXxx`（`createGameEngine`, `createGameState`）
- 单函数不超过 40 行；超过则拆分 Rule

## 2.5 注释规范

- 代码应自解释；注释解释 **为什么**，不是 **是什么**
- 公共 API 用 TSDoc（`/** ... */`）
- 禁止注释掉的死代码进 main

## 2.6 空行风格

与 `01-project-overview.md` 及现有代码一致：

- 函数体内部逻辑块之间空行
- 文件末尾保留一个换行

## 2.7 示例：好的 Rule

```typescript
export function calcRent(
  tile: Tile,
  board: Board,
  owner: Player
): number {
  if (!tile.property || tile.property.mortgaged) {
    return 0;
  }

  const monopoly = hasMonopoly(board, owner, tile.property.group);

  return rentTable[tile.property.level] * (monopoly ? 2 : 1);
}
```

## 2.8 示例：坏的 Handler

```typescript
// ❌ 直接改 state
player.money -= 500;

// ❌ 内置 random
const dice = Math.random() * 6;

// ❌ import React
import { useState } from "react";
```

---

# 3. 目录规范

## 3.1 顶层结构

```
Monopoly-Engine/
├── docs/                 # 设计文档（本文档系列）
├── src/
│   ├── engine/           # 核心 Engine（无 UI 依赖）
│   ├── features/         # React 功能模块（Presentation）
│   ├── hooks/            # React Hooks（Engine 桥接）
│   ├── data/             # 静态配置（Board、Cards、Config）
│   ├── constants/        # 枚举与常量
│   ├── types/            # 跨层共享类型
│   ├── styles/           # 全局样式
│   └── app/              # React 入口
├── tests/                # 测试（与 src 镜像）
├── scripts/              # Benchmark、代码生成
├── package.json
└── README.md
```

## 3.2 engine/ 内部

```
engine/
├── domain/           # 数据模型（02-domain-model.md）
├── commands/         # Command 类型定义
├── handlers/         # 业务流程
├── rules/            # 纯函数规则
├── bus/              # Command Bus
├── services/         # Random、Logger、Clock
├── events/           # GameEvent（未来）
├── utils/            # invariant、assert
├── GameEngine.ts     # 接口
├── GameEngineImpl.ts # 实现
├── GameContext.ts
└── createGameEngine.ts
```

## 3.3 依赖方向

```
features/ → hooks/ → engine/

engine/ → data/, constants/

engine/ ✗→ features/, react
```

## 3.4 禁止事项

| 禁止 | 原因 |
|------|------|
| `engine/` import `react` | 破坏 Engine Independent |
| UI 修改 Domain 对象 | 破坏 Immutable |
| `data/` import `engine/` | 静态配置应纯净 |
| 双份 Model（`models/` 与 `domain/` 长期并存） | 单一事实来源 |

当前 `src/models/` 为 **待删除的过渡**；新代码只写 `engine/domain/`。

## 3.5 features/ 组织

按 **游戏功能** 而非技术类型：

```
features/
├── board/
├── dice/
├── player/
├── economy/
├── land/
└── ai/
```

每个 feature 含组件；不含业务 Rule。

## 3.6 测试目录镜像

```
tests/
├── engine/
│   ├── rules/
│   │   └── dice.test.ts
│   └── handlers/
│       └── RollDiceHandler.test.ts
└── integration/
    └── fullTurn.test.ts
```

---

# 4. PR 规范

## 4.1 分支命名

```
feature/roll-dice-phase
fix/rent-calculation
docs/domain-model-update
refactor/handler-registry
test/economy-rules
```

## 4.2 PR 标题

```
<type>(<scope>): <subject>
```

类型：`feat` | `fix` | `docs` | `refactor` | `test` | `chore`

示例：

```
feat(engine): add Phase validation to dispatch
fix(rules): correct monopoly rent doubling
docs(domain): document Bank entity
```

## 4.3 PR 描述模板

```markdown
## Summary
- 简述改动（1–3 条）

## Related Docs
- 02-domain-model.md §X（如有）

## Test Plan
- [ ] npm run lint
- [ ] npm run test
- [ ] 手动：掷骰 → 移动 → 购地

## Breaking Changes
- 无 / 列出
```

## 4.4 审查要点

Reviewer 检查：

1. 是否违反分层架构？
2. Domain 变更是否同步文档？
3. Rule 是否可单测？是否有测试？
4. 是否引入 `Math.random()`？
5. Command 是否可序列化？

## 4.5 PR 大小

- 理想：< 400 行 diff
- 超过 800 行：拆分或说明理由
- 文档 PR 可例外

## 4.6 合并策略

- `main` 分支保护
- 至少 1 approve（solo 项目可 self-merge after CI）
- Squash merge 保持历史整洁

---

# 5. Commit 规范

## 5.1 Conventional Commits

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

## 5.2 Type 列表

| type | 用途 |
|------|------|
| feat | 新功能 |
| fix | Bug 修复 |
| docs | 仅文档 |
| refactor | 重构，无行为变化 |
| test | 测试 |
| chore | 构建、依赖 |
| perf | 性能 |

## 5.3 示例

```
feat(handlers): implement BuyLandHandler with economy rule

fix(dice): use seeded random instead of Math.random

docs: add engine architecture document

refactor(bus): replace gameReducer with HandlerRegistry
```

## 5.4 规则

- _subject 用英文祈使句，≤ 72 字符_
- 一个 commit 一个逻辑变更
- 不 commit `node_modules`、`.env`、本地 IDE 配置
- 文档与代码同步变更 **同一 PR**，可分 commit

## 5.5 Breaking Change

```
feat(domain)!: rename lands to ownedTileIds

BREAKING CHANGE: Player.lands removed, use ownedTileIds
```

---

# 6. 测试规范

## 6.1 测试框架（规划）

| 工具 | 用途 |
|------|------|
| vitest | 单元 / 集成 |
| @testing-library/react | UI 组件（少量） |

安装后脚本：

```json
"test": "vitest run",
"test:watch": "vitest"
```

## 6.2 测试金字塔

```
        ╱ E2E ╲          少量：完整一局
       ╱───────╲
      ╱ Handler ╲        中量：命令链
     ╱───────────╲
    ╱    Rule     ╲      大量：纯函数
   ╱───────────────╲
```

**Rule 测试优先**。

## 6.3 Rule 测试模板

```typescript
describe("diceRule.roll", () => {
  it("returns total between 2 and 12", () => {
    const random = new FixedRandomService([3, 4]);
    const next = rollDice(initialState, random);

    expect(next.dice.total).toBe(7);
    expect(next.dice.isDouble).toBe(false);
  });
});
```

## 6.4 Handler 测试

Mock `dispatch`，断言：

- 返回的 state 字段
- dispatch 被调用的 Command 序列

## 6.5 集成测试

```typescript
it("completes buy flow", () => {
  const engine = createGameEngine({ seed: 1 });
  engine.dispatch({ type: CommandType.ROLL_DICE });
  // ... assert phase, position, money
});
```

## 6.6 覆盖率目标

| 模块 | 目标 |
|------|------|
| rules/ | ≥ 90% |
| handlers/ | ≥ 80% |
| engine/ 整体 | ≥ 75% |
| features/ | 不强制（UI） |

## 6.7 CI

```yaml
- npm run lint
- npm run test
- npm run build
```

三项全绿方可合并。

---

# 7. Benchmark

## 7.1 目的

- 回归性能（dispatch 耗时）
- 平衡性模拟（AI 千局统计）
- 验证 Deterministic（同 seed 同结果）

## 7.2 脚本位置

```
scripts/
├── benchmark-dispatch.ts
└── simulate-games.ts
```

## 7.3 dispatch 基准

```typescript
const engine = createGameEngine({ seed: 0 });
const start = performance.now();

for (let i = 0; i < 100_000; i++) {
  engine.dispatch({ type: CommandType.ROLL_DICE });
  engine.dispatch({ type: CommandType.NEXT_TURN });
}

console.log(`100k commands: ${performance.now() - start}ms`);
```

本地记录 baseline；PR 回归 > 20% 需说明。

## 7.4 模拟基准

```
simulate-games --seeds 0..9999 --ai heuristic

输出：CSV（seed, winner, rounds, duration）
```

## 7.5 运行

```json
"benchmark": "tsx scripts/benchmark-dispatch.ts"
```

Benchmark 不进 CI 阻塞（可选 weekly job）。

---

# 8. ADR（Architecture Decision Record）

## 8.1 何时写 ADR

- 选择技术方案存在多种合理替代
- 影响 Domain 或公共 API
- 不可逆或迁移成本高

示例：为何用 Command 而非 Event Sourcing、为何同步 dispatch。

## 8.2 存放位置

```
docs/adr/
├── 0001-command-driven-architecture.md
├── 0002-immutable-game-state.md
├── 0003-handler-rule-separation.md
└── README.md
```

## 8.3 ADR 模板

```markdown
# ADR-0001: Command Driven Architecture

Date: 2026-06-30
Status: Accepted

## Context
（问题背景）

## Decision
（决定内容）

## Consequences
### Positive
- ...

### Negative
- ...

## Alternatives Considered
- Event Sourcing：...
```

## 8.4 状态

- Proposed → Accepted → Deprecated → Superseded

Superseded 时链接新 ADR。

## 8.5 与主文档关系

| 文档 | 内容 |
|------|------|
| 01-project-overview | 愿景与原则 |
| 02-domain-model | 数据模型 |
| 03-engine-architecture | 运行时架构 |
| ADR | 单项决策的来龙去脉 |

---

# 9. Git Flow

## 9.1 分支模型

```
main          ← 始终可发布
  ↑
  merge PR
  ↑
feature/*     ← 日常开发
fix/*
docs/*
```

## 9.2 版本标签

```
v0.5.0-draft
v0.6.0
v1.0.0
```

预发布：`v0.6.0-beta.1`

## 9.3 工作流

```
1. git checkout main && git pull
2. git checkout -b feature/my-feature
3. 开发 + 测试 + lint
4. git push -u origin feature/my-feature
5. 开 PR → review → merge
6. 删除 feature 分支
```

## 9.4 Hotfix

```
main 有紧急 bug：

git checkout -b fix/critical-bug main
→ fix → PR → merge main
→ cherry-pick 到 release 分支（如有）
```

## 9.5 大版本 Domain 变更

```
1. 更新 02-domain-model.md
2. 写 ADR
3. 实现 + migration
4. major version bump
```

---

# 10. Release Flow

## 10.1 版本号（SemVer）

```
MAJOR.MINOR.PATCH

MAJOR：Domain / API breaking
MINOR：新功能，向后兼容
PATCH：Bug fix
```

## 10.2 发布检查清单

- [ ] `npm run lint` 通过
- [ ] `npm run test` 通过
- [ ] `npm run build` 通过
- [ ] CHANGELOG 更新
- [ ] 文档版本号同步（Version: vX.Y）
- [ ] ADR 状态正确

## 10.3 CHANGELOG 格式

```markdown
# Changelog

## [0.6.0] - 2026-07-15

### Added
- Phase state machine
- SeededRandom service

### Changed
- GameState: add `phase` field

### Fixed
- Rent calculation for utilities
```

## 10.4 发布步骤（未来 npm 包）

```
1. 合并 release PR（version bump）
2. git tag v0.6.0
3. git push origin v0.6.0
4. npm publish（engine 包）
5. GitHub Release notes
```

当前 monorepo 为 private；先打 tag + Release，npm 拆分后执行 publish。

## 10.5 Engine 与 UI 分包（远期）

```
@monopoly/engine      ← 无 React
@monopoly/react-ui    ← 依赖 engine
```

Release 可独立版本；engine major bump 时 react-ui 跟进。

---

# 11. 本地开发

## 11.1 环境

```bash
node >= 20
npm install
npm run dev      # Vite + React
npm run lint
npm run build
```

## 11.2 推荐 IDE 设置

- Format on Save
- TypeScript strict
- 路径别名 `@/` 识别（tsconfig paths）

## 11.3 调试 Engine（无 UI）

```typescript
// scripts/play-one-turn.ts
import { createGameEngine } from "@/engine";
import { CommandType } from "@/engine/commands";

const engine = createGameEngine({ seed: 42 });
engine.dispatch({ type: CommandType.ROLL_DICE });
console.log(engine.getState());
```

Engine 必须能脱离 React 运行——这是 Goal 1 的验收标准。

---

# 12. AI Agent 协作规范

使用 Cursor / Copilot 时：

1. **先读 docs/** 再写代码
2. 不得扩大 scope（用户没要的 refactor 不做）
3. Domain 变更先改 `02-domain-model.md`
4. 不自动 commit（除非用户明确要求）
5. 回复使用简体中文（项目约定）

Agent 产出 PR 必须符合本文 Commit / PR 规范。

---

# 13. 文档维护

| 变更类型 | 需更新文档 |
|----------|------------|
| 新增 Domain 字段 | 02-domain-model.md |
| 新增 Command / Handler | 03-engine-architecture.md |
| 规划新高级功能 | 04-advanced-features.md |
| 规范变更 | 05-development-guide.md |
| 重大决策 | docs/adr/ |

文档 Version 与 Release 主版本对齐。

---

# 14. 总结

Monopoly Engine 的工程文化：

```
Domain First     → 先文档，后代码
Engine First     → UI 是 Client
Test Rules       → 纯函数最好测
Small PRs        → 易审查、易回滚
Deterministic    → 可 Replay、可 Benchmark
```

遵循本指南，代码库可长期演进而不腐化。

如有规范冲突，优先级：

```
01 愿景 > 02 Domain > 03 架构 > ADR > 05 本指南 > 现有代码习惯
```

现有代码与文档不一致时，**以文档为准**，逐步迁移代码。
