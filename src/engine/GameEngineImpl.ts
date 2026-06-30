import type { GameEngine } from "./GameEngine";
import type { GameContext } from "./GameContext";

import { createGameState } from "./createGameState";

import type { Command } from "@/engine/commands";
import { gameReducer } from "./reducers/gameReducer";

import type { GameState } from "@/engine/models/GameState";

import { RandomServiceImpl } from "@/engine/services/RandomServiceImpl";

export class GameEngineImpl implements GameEngine {

  private state: GameState;

  private readonly context: GameContext;

  private readonly listeners: Array<(state: GameState) => void> = [];

  constructor() {

    this.state = createGameState();

    this.context = {
      random: new RandomServiceImpl(),
    };

  }

  getState(): GameState {

    return this.state;

  }

  dispatch(command: Command): void {

    this.state = gameReducer(
      this.state,
      command,
      this.context
    );

    this.notify();

  }

  subscribe(listener: (state: GameState) => void): () => void {

    this.listeners.push(listener);

    return () => {

      const index = this.listeners.indexOf(listener);

      if (index >= 0) {

        this.listeners.splice(index, 1);

      }

    };

  }

  private notify(): void {

    this.listeners.forEach((listener) => {

      listener(this.state);

    });

  }

}