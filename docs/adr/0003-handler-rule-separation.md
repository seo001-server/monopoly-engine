# ADR-0003: Handler / Rule Separation

Date: 2026-07-02
Status: Accepted

## Context

Game logic mixes orchestration (when to dispatch next command, logging, phase transitions) with pure calculations (rent, movement, bankruptcy). Mixing both in one layer makes unit testing difficult.

## Decision

- **Handlers** (`engine/handlers/`) — implement `CommandHandler.execute`, call rules, dispatch follow-ups, append logs
- **Rules** (`engine/rules/`) — pure functions, no dispatch, no random, no I/O

Randomness is injected via `GameContext.random` (SeededRandom in production, fixed sequences in tests).

## Consequences

### Positive

- Rule tests are fast and deterministic (>60% of engine tests target rules)
- Handlers stay thin orchestrators
- New features add rule + handler without touching unrelated modules

### Negative

- Two files per feature (handler + rule)
- Handlers must not duplicate rule checks already in `getLegalCommands()`

## Alternatives Considered

- **Fat handlers** — rejected; early code became hard to test
- **Rules dispatching commands** — rejected; breaks pure function guarantee
