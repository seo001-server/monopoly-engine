import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";

export interface GameEngine {
  getState(): GameState;

  dispatch(command: Command): void;

  subscribe(listener: (state: GameState) => void): () => void;
}