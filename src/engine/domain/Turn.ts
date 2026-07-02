import type { PlayerId } from "./Player";

export interface Turn {
  readonly round: number;
  readonly currentPlayerId: PlayerId;
  readonly consecutiveDoubles: number;
}
