import type { GameState } from "@/engine/models/GameState";
import type { Command } from "@/engine/commands";

export interface GameEngine {

    getState(): GameState;

    dispatch(command: Command): void;

    subscribe(
        listener: (state: GameState) => void
    ): () => void;

}