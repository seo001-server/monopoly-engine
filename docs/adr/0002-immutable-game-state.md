# ADR-0002: Immutable Game State

Date: 2026-07-02
Status: Accepted

## Context

Replay, time-travel debugging, and invariant checking require predictable state transitions. Mutable shared state makes it easy to violate domain invariants (e.g. `ownerId` ↔ `ownedTileIds`).

## Decision

`GameState` and nested domain objects use `readonly` fields. Handlers and rules return new state objects via spread/copy. `GameState.version` increments on every successful command. Dev mode runs `assertInvariants()` after each transition.

## Consequences

### Positive

- State snapshots are safe to serialize (`JSON.stringify`)
- Easier reasoning in tests and React subscriptions
- Supports future undo/history wrappers

### Negative

- Some allocation overhead on large boards (acceptable at current scale)

## Alternatives Considered

- **Immer** — not adopted; plain spreads match team conventions and keep engine UI-free
- **Mutable state with structural sharing** — rejected for clarity and TypeScript strictness
