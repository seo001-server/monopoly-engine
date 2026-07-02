import type { GameState } from "@/engine/domain/GameState";
import type { Command } from "@/engine/commands";
import type { GameEvent } from "@/engine/events/GameEvent";

export interface SerializedGame {
  readonly formatVersion: "1.0";
  readonly savedAt: number;
  readonly state: GameState;
  readonly commandHistory?: readonly Command[];
}

export interface ReplayFile {
  readonly replayVersion: "1.0";
  readonly initialState: GameState;
  readonly commands: readonly Command[];
  readonly events?: readonly GameEvent[];
}
