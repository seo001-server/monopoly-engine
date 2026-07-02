import type { RandomService } from "@/engine/services/RandomService";
import type { Logger } from "@/engine/services/Logger";
import type { Clock } from "@/engine/services/Clock";

export interface GameContext {
  readonly random: RandomService;
  readonly logger: Logger;
  readonly clock: Clock;
}
