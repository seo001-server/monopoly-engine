# Monopoly Engine

Deterministic, command-driven Monopoly game engine with a React client.

## Goals

- **Engine First** — rules live in `src/engine/`, no UI dependency
- **Immutable State** — every change produces a new `GameState`
- **Command Driven** — all actions go through `engine.dispatch(command)`
- **Deterministic** — same seed → same outcome (CLI, tests, replay)

## Quick Start

```bash
npm install
npm run dev      # React client (http://localhost:5173)
npm run play     # headless CLI demo
npm run test     # vitest
npm run lint     # oxlint
npm run build    # production build
```

## Architecture

```
Presentation (features/, hooks/)
        │ dispatch / subscribe
Application (GameEngineImpl)
        │ Command Bus (Queue + Registry)
Handlers → Rules → Domain (GameState)
```

Key APIs:

| API | Purpose |
|-----|---------|
| `dispatch(command)` | apply player / AI action |
| `getLegalCommands()` | list valid commands for current phase |
| `serialize()` | save game to JSON |
| `exportReplay()` | export initialState + command history |
| `replay(commands)` | deterministically re-run commands |

## Commands

Core commands include `ROLL_DICE`, `BUY_LAND`, `PAY_RENT`, `BUILD_HOUSE`, `MORTGAGE`, `SURRENDER`, `FLY_TO_AIRPORT`, etc. See `src/engine/commands/CommandType.ts`.

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/01-project-overview.md](docs/01-project-overview.md) | vision & acceptance criteria |
| [docs/02-domain-model.md](docs/02-domain-model.md) | data model |
| [docs/03-engine-architecture.md](docs/03-engine-architecture.md) | runtime architecture |
| [docs/04-advanced-features.md](docs/04-advanced-features.md) | save/replay/AI |
| [docs/05-development-guide.md](docs/05-development-guide.md) | engineering standards |
| [docs/01-TODO.md](docs/01-TODO.md) | milestone checklist |
| [docs/adr/](docs/adr/) | architecture decision records |

## Project Structure

```
src/
├── engine/       # core game engine (no React)
├── features/     # React UI modules
├── hooks/        # useGameEngine, useGameState, useGameSession
├── data/         # board, cards, config
└── app/          # React entry
tests/            # vitest (mirrors engine/)
scripts/play.ts   # CLI runner
```

## Save / Replay

- **Save/Load** — in-game buttons persist `SerializedGame` to `localStorage`
- **Export Replay** — downloads `ReplayFile` (initialState + commands[])
- Engine-level `replay(commands)` reproduces outcomes bit-for-bit (see `tests/engine/m4.test.ts`)

## License

Private project.
