import { CommandType } from "@/engine/commands";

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
    if (this.handlers.has(type)) {
      throw new Error(
        `Handler already registered for command: ${type}`
      );
    }

    this.handlers.set(type, handler);
  }

  has(type: CommandType): boolean {
    return this.handlers.has(type);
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

  clear(): void {
    this.handlers.clear();
  }
}