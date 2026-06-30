import type { Command } from "@/engine/commands";
import type { CommandType } from "@/engine/commands";

import type { CommandHandler } from "./CommandHandler";

export class HandlerRegistry {

  private readonly handlers = new Map<
    CommandType,
    CommandHandler
  >();

  register(
    type: CommandType,
    handler: CommandHandler
  ): void {

    this.handlers.set(type, handler);

  }

  get(type: CommandType): CommandHandler {

    const handler = this.handlers.get(type);

    if (!handler) {

      throw new Error(
        `No handler registered for command: ${type}`
      );

    }

    return handler;

  }

}