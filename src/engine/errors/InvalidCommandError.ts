import type { CommandType } from "@/engine/commands/CommandType";
import type { Phase } from "@/engine/domain/Phase";

export class InvalidCommandError extends Error {
  readonly phase: Phase;

  readonly commandType: CommandType;

  constructor(phase: Phase, commandType: CommandType) {
    super(`Invalid command ${commandType} in phase ${phase}`);
    this.name = "InvalidCommandError";
    this.phase = phase;
    this.commandType = commandType;
  }
}
