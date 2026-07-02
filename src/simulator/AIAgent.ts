import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";

export interface AIAgent {
  readonly name: string;
  decide(state: GameState, options: readonly Command[]): Command;
}
