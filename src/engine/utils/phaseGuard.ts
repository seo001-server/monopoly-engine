import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { InvalidCommandError } from "@/engine/errors/InvalidCommandError";

import type { Command } from "@/engine/commands";
import type { CommandType as CommandTypeValue } from "@/engine/commands/CommandType";
import type { Phase as PhaseType } from "@/engine/domain/Phase";
import type { GameState } from "@/engine/domain/GameState";

export const PHASE_COMMANDS: Record<PhaseType, readonly CommandTypeValue[]> = {
  [Phase.WAIT_ROLL]: [
    CommandType.ROLL_DICE,
    CommandType.PAY_JAIL_FINE,
    CommandType.BUILD_HOUSE,
    CommandType.SELL_HOUSE,
    CommandType.MORTGAGE,
    CommandType.SELL_PROPERTY,
    CommandType.SURRENDER,
  ],
  [Phase.MOVING]: [CommandType.MOVE_PLAYER],
  [Phase.LAND_EVENT]: [
    CommandType.LAND_EVENT,
    CommandType.PASS_START,
  ],
  [Phase.BUY_DECISION]: [
    CommandType.BUY_LAND,
    CommandType.DECLINE_BUY,
  ],
  [Phase.PAY_RENT]: [CommandType.PAY_RENT],
  [Phase.CARD_DRAW]: [CommandType.RESOLVE_CARD],
  [Phase.AUCTION]: [],
  [Phase.END_TURN]: [
    CommandType.NEXT_TURN,
    CommandType.BUILD_HOUSE,
    CommandType.SELL_HOUSE,
    CommandType.MORTGAGE,
    CommandType.SELL_PROPERTY,
    CommandType.SURRENDER,
  ],
  [Phase.AIRPORT_SELECT]: [
    CommandType.FLY_TO_AIRPORT,
    CommandType.SKIP_AIRPORT_FLY,
  ],
  [Phase.GAME_OVER]: [],
};

export function assertValidPhase(
  state: GameState,
  command: Command
): void {
  if (state.phase === Phase.GAME_OVER) {
    throw new InvalidCommandError(state.phase, command.type);
  }

  const allowed = PHASE_COMMANDS[state.phase];

  if (!allowed.includes(command.type)) {
    throw new InvalidCommandError(state.phase, command.type);
  }
}

export function isValidPhase(
  state: GameState,
  command: Command
): boolean {
  if (state.phase === Phase.GAME_OVER) {
    return false;
  }

  return PHASE_COMMANDS[state.phase].includes(command.type);
}
