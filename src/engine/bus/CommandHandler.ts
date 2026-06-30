import type { GameState } from "@/engine/domain/GameState";
import type { Command } from "@/engine/commands";
import type { GameContext } from "@/engine/GameContext";
import type { Dispatcher } from "./Dispatcher";

export interface CommandHandler<T extends Command = Command> {
  execute(
    state: GameState,
    command: T,
    context: GameContext,
    dispatch: Dispatcher
  ): GameState;
}