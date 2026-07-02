import type { AIAgent } from "./AIAgent";

import type { Command } from "@/engine/commands";
import type { GameState } from "@/engine/domain/GameState";
import type { RandomService } from "@/engine/services/RandomService";

export class RandomAI implements AIAgent {
  readonly name = "RandomAI";

  private readonly random: RandomService;

  constructor(random: RandomService) {
    this.random = random;
  }

  decide(_state: GameState, options: readonly Command[]): Command {
    if (options.length === 0) {
      throw new Error("RandomAI: no legal commands");
    }

    const index = this.random.nextInt(0, options.length - 1);

    return options[index]!;
  }
}
