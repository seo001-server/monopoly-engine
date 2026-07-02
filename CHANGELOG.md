# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.5.0] - 2026-07-02

### Added

- Full command-driven engine with Handler/Rule/Bus architecture
- React client (`features/`) with board, HUD, buy dialog, airport panel
- `getLegalCommands()`, `GameEvent` emit, `serialize()` / `replay()` / `exportReplay()`
- CLI runner (`npm run play`)
- Save/Load via localStorage and Replay JSON export in UI
- `useGameSession` hook bridging engine + persistence
- Vitest suite (125+ tests)
- GitHub Actions CI (lint + test + build)
- ADR 0001–0003, rewritten README

### Changed

- Migrated from reducer prototype to HandlerRegistry + CommandQueue
- Structured `GameLogEntry[]` replaces string logs
- Phase state machine with `phaseGuard`

### Fixed

- Negative step movement (`calcMove`) for backward card effects
- Birthday card now transfers money from each player (`COLLECT_FROM_EACH`)
- Invalid command strategy: `warn` mode for UI, `throw` for tests
