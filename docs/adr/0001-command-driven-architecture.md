# ADR-0001: Command Driven Architecture

Date: 2026-07-02
Status: Accepted

## Context

The game needs a single authoritative way to mutate state that works for React UI, CLI, AI, replay, and future network sync. Multiple ad-hoc state update paths would make testing and determinism impossible.

## Decision

All game mutations go through `engine.dispatch(command)`. Commands are plain serializable objects (`CommandType` + payload). Handlers orchestrate rules and may enqueue follow-up commands via the Command Bus queue.

## Consequences

### Positive

- Replay and network lockstep can record/replay the same command stream
- Phase guards apply uniformly at the bus layer
- UI, CLI, and AI share one code path

### Negative

- More boilerplate than a single reducer
- Internal handler chains (e.g. ROLL_DICE → MOVE_PLAYER) require a queue

## Alternatives Considered

- **Redux-style reducer** — rejected; harder to extend with handler-specific orchestration
- **Event Sourcing only** — rejected for v1; events are derived outputs, commands are inputs
