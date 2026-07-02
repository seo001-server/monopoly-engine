import { CommandType } from "@/engine/commands";

import type { AIAgent } from "./AIAgent";
import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";

const COMMAND_PRIORITY: readonly CommandType[] = [
  CommandType.BUY_LAND,
  CommandType.BUILD_HOUSE,
  CommandType.PAY_RENT,
  CommandType.RESOLVE_CARD,
  CommandType.FLY_TO_AIRPORT,
  CommandType.ROLL_DICE,
  CommandType.NEXT_TURN,
  CommandType.PAY_JAIL_FINE,
  CommandType.DECLINE_BUY,
  CommandType.SKIP_AIRPORT_FLY,
  CommandType.SELL_HOUSE,
  CommandType.MORTGAGE,
  CommandType.SELL_PROPERTY,
  CommandType.SURRENDER,
];

export class GreedyAI implements AIAgent {
  readonly name = "GreedyAI";

  decide(_state: GameState, options: readonly Command[]): Command {
    if (options.length === 0) {
      throw new Error("GreedyAI: no legal commands");
    }

    for (const type of COMMAND_PRIORITY) {
      const match = options.find((command) => command.type === type);

      if (match) {
        return match;
      }
    }

    return options[0]!;
  }
}
