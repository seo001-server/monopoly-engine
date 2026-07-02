import type { GameEngineExtended } from "./GameEngineExtended";
import type { GameContext } from "./GameContext";

import {
  createGameState,
  type GameConfig,
} from "./createGameState";

import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";
import type { GameEvent } from "@/engine/events/GameEvent";
import type { ReplayFile, SerializedGame } from "@/engine/SerializedGame";

import {
  CommandQueue,
  HandlerRegistry,
  type Dispatcher,
} from "@/engine/bus";

import { registerHandlers } from "@/engine/handlers/registerHandlers";
import { getLegalCommands } from "@/engine/rules/legalCommands";
import { emitEventsFromLogs } from "@/engine/events/emitEvents";
import { InvalidCommandError } from "@/engine/errors/InvalidCommandError";
import { ConsoleLogger } from "@/engine/services/LoggerImpl";
import { SeededRandom } from "@/engine/services/SeededRandom";
import { SystemClock } from "@/engine/services/SystemClock";
import { assertValidPhase } from "@/engine/utils/phaseGuard";
import { assertInvariants } from "@/engine/utils/invariant";

export type InvalidCommandMode = "throw" | "warn";

export class GameEngineImpl implements GameEngineExtended {
  private state: GameState;

  private readonly initialState: GameState;

  private readonly context: GameContext;

  private readonly registry: HandlerRegistry;

  private readonly queue: CommandQueue;

  private readonly invalidCommandMode: InvalidCommandMode;

  private readonly listeners: Array<(state: GameState) => void> = [];

  private readonly eventListeners: Array<(event: GameEvent) => void> = [];

  private events: GameEvent[] = [];

  private commandHistory: Command[] = [];

  constructor(config: GameConfig = {}) {
    this.initialState = config.initialState ?? createGameState(config);
    this.state = this.initialState;
    this.invalidCommandMode = config.invalidCommandMode ?? "throw";

    this.context = {
      random: new SeededRandom(this.state.seed),
      logger: config.logger ?? new ConsoleLogger(),
      clock: config.clock ?? new SystemClock(),
    };

    this.registry = new HandlerRegistry();
    registerHandlers(this.registry);
    this.queue = new CommandQueue();

    assertInvariants(this.state);
  }

  getState(): GameState {
    return this.state;
  }

  dispatch(command: Command): void {
    this.context.logger.debug("dispatch", {
      type: command.type,
      phase: this.state.phase,
    });

    this.commandHistory.push(command);
    this.queue.enqueue(command);
    this.drainQueue();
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

  subscribeEvents(listener: (event: GameEvent) => void): () => void {
    this.eventListeners.push(listener);

    return () => {
      const index = this.eventListeners.indexOf(listener);

      if (index >= 0) {
        this.eventListeners.splice(index, 1);
      }
    };
  }

  getLegalCommands(): Command[] {
    return getLegalCommands(this.state);
  }

  getEvents(): readonly GameEvent[] {
    return this.events;
  }

  clearEvents(): void {
    this.events = [];
  }

  getCommandHistory(): readonly Command[] {
    return this.commandHistory;
  }

  serialize(): SerializedGame {
    return {
      formatVersion: "1.0",
      savedAt: this.context.clock.now(),
      state: this.state,
      commandHistory: [...this.commandHistory],
    };
  }

  exportReplay(): ReplayFile {
    return {
      replayVersion: "1.0",
      initialState: this.initialState,
      commands: [...this.commandHistory],
      events: [...this.events],
    };
  }

  replay(commands: readonly Command[]): GameState {
    for (const command of commands) {
      this.dispatch(command);
    }

    return this.getState();
  }

  private drainQueue(): void {
    const dispatch: Dispatcher = (nextCommand) => {
      this.queue.enqueue(nextCommand);
    };

    while (!this.queue.isEmpty()) {
      const command = this.queue.dequeue();

      if (!command) {
        break;
      }

      if (!this.validatePhase(command)) {
        continue;
      }

      const handler = this.registry.get(command.type);
      const previousVersion = this.state.version;
      const previousLogCount = this.state.logs.length;

      this.state = handler.execute(
        this.state,
        command,
        this.context,
        dispatch
      );

      this.state = {
        ...this.state,
        version: this.state.version + 1,
      };

      assertInvariants(this.state, previousVersion);

      const newEvents = emitEventsFromLogs(
        previousLogCount,
        this.state.logs,
        this.context.clock
      );

      for (const event of newEvents) {
        this.events.push(event);
        this.notifyEvent(event);
      }
    }
  }

  private validatePhase(command: Command): boolean {
    try {
      assertValidPhase(this.state, command);
      return true;
    } catch (error) {
      if (!(error instanceof InvalidCommandError)) {
        throw error;
      }

      if (this.invalidCommandMode === "warn") {
        this.context.logger.warn(error.message, {
          phase: error.phase,
          commandType: error.commandType,
        });
        return false;
      }

      throw error;
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      listener(this.state);
    });
  }

  private notifyEvent(event: GameEvent): void {
    this.eventListeners.forEach((listener) => {
      listener(event);
    });
  }
}
