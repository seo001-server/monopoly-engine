import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";
import type { GameEvent } from "@/engine/events/GameEvent";
import type { ReplayFile, SerializedGame } from "@/engine/SerializedGame";

import type { GameEngine } from "./GameEngine";

export interface GameEngineExtended extends GameEngine {
  getLegalCommands(): Command[];

  getEvents(): readonly GameEvent[];

  clearEvents(): void;

  getCommandHistory(): readonly Command[];

  serialize(): SerializedGame;

  exportReplay(): ReplayFile;

  replay(commands: readonly Command[]): GameState;
}
