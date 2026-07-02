# Monopoly Engine

Version: v0.5 Draft

Author: ChatGPT & seo001

Status: Draft

---

# 1. Project Vision

## 1.1 Why Monopoly Engine?

大多数开源大富翁项目都是围绕某一种 UI 技术开发，例如：

- React Monopoly
- Unity Monopoly
- Godot Monopoly
- Java Swing Monopoly

这些项目都有一个共同的问题：

**游戏规则与 UI 强耦合。**

例如：

```
Button Click

↓

修改 React State

↓

UI 更新
```

这意味着：

- 无法复用游戏逻辑
- 无法做 AI
- 无法做 Replay
- 无法做 Server
- 无法做 CLI
- 无法做自动测试

因此，本项目的目标不是开发一个 React 游戏，而是开发一个真正独立的 Monopoly Engine。

React 只是 Engine 的一个 Client。

未来 Engine 可以运行在：

- React
- Vue
- Electron
- Node.js
- CLI
- AI Simulator
- Dedicated Server

所有平台共用同一套游戏规则。

---

# 2. Design Goals

Monopoly Engine 必须满足以下目标。

## Goal 1

Engine Independent

Engine 不依赖任何 UI。

禁止：

- React
- DOM
- HTML
- CSS
- Browser API

Engine 必须能够直接运行：

```
node engine.js
```

即可完成一整局游戏。

---

## Goal 2

Deterministic

相同随机种子必须得到完全一致的游戏结果。

例如：

Seed = 12345

必须保证：

```
Roll

6

↓

Move

↓

Buy

↓

Tax

↓

Victory
```

任何机器都一致。

这样：

Replay

AI

Network Sync

全部成立。

---

## Goal 3

Immutable State

Engine 永远不会修改已有 State。

例如：

错误：

```
player.cash -= 500
```

正确：

```
return {

    ...state,

    players: nextPlayers

}
```

原因：

Immutable 可以带来：

- Replay
- Undo
- Time Travel
- AI Search
- Snapshot Compare

---

## Goal 4

Command Driven

所有游戏行为都是 Command。

例如：

```
ROLL_DICE

MOVE_PLAYER

BUY_LAND

SELL_PROPERTY

PAY_RENT

END_TURN
```

禁止：

```
engine.move()

engine.buy()

engine.pay()
```

所有逻辑必须：

```
dispatch(command)
```

进入 Engine。

---

## Goal 5

Rule Based

Engine 不直接修改 State。

Handler：

负责流程。

Rule：

负责计算。

例如：

```
RollDiceHandler

↓

DiceRule

↓

GameState
```

而不是：

```
Handler

↓

直接修改 Player
```

---

# 3. Architecture

整体架构如下。

```
             React

                │

                ▼

        GameEngine API

                │

                ▼

          Command Bus

                │

                ▼

         Handler Registry

                │

                ▼

        Command Handler

                │

                ▼

              Rule

                │

                ▼

          GameState

                │

                ▼

          State Changed

                │

                ▼

            React UI
```

React 永远不会：

- 修改 Player
- 修改 Tile
- 修改 Money

React 只能：

发送 Command。

渲染 State。

---

# 4. Layered Architecture

Engine 分为六层。

```
Presentation

↓

Application

↓

Command Bus

↓

Handler

↓

Rule

↓

Domain
```

每一层都有明确职责。

Presentation

负责：

React

Vue

CLI

Electron

Application

负责：

GameEngine

生命周期。

Command Bus

负责：

Command Queue

Dispatcher

Registry

Handler

负责：

业务流程。

Rule

负责：

计算。

Domain

负责：

数据模型。

禁止跨层调用。

例如：

Rule 禁止调用 React。

React 禁止修改 Domain。

---

# 5. Project Structure

未来项目目录如下。

src/

    engine/

        domain/

        commands/

        handlers/

        rules/

        bus/

        services/

        events/

        utils/

        GameEngine.ts

        GameEngineImpl.ts

        createGameEngine.ts

    ui/

    data/

docs/

tests/

README.md

以后：

Engine 可以独立发布：

```
npm install monopoly-engine
```

React UI：

```
npm install monopoly-react
```

二者完全独立。

---

# 6. Core Principles

整个项目遵循以下原则：

1. Engine First

UI 永远只是 Client。

2. Domain First

先设计模型。

再写代码。

3. Immutable First

所有 State 不可变。

4. Event Driven

所有行为都是事件。

5. Command Driven

所有操作都是 Command。

6. Test First

Rule 必须可以单独测试。

7. Pure Function

Rule 不允许副作用。

8. Dependency Injection

所有随机数、时间、日志均来自 Context。

9. Single Responsibility

一个类只有一个职责。

10. Open for Extension

允许新增规则，而不是修改旧规则。