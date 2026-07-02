import type { PlayerId } from "./Player";

export const VictoryReason = {
  LastStanding: "LastStanding",
  RoundLimit: "RoundLimit",
  NetWorth: "NetWorth",
  Surrender: "Surrender",
} as const;

export type VictoryReason =
  (typeof VictoryReason)[keyof typeof VictoryReason];

export interface Victory {
  readonly reason: VictoryReason;
  readonly winnerId: PlayerId;
  readonly rankings: readonly PlayerId[];
}
