import type { CharacterId } from "@/data/characters";
import type { ItemId } from "@/data/items";

export type PlayerId = number;

export const PlayerStatus = {
  Active: "Active",
  Bankrupt: "Bankrupt",
  Winner: "Winner",
} as const;

export type PlayerStatus =
  (typeof PlayerStatus)[keyof typeof PlayerStatus];

export interface Player {
  readonly id: PlayerId;
  readonly characterId: CharacterId;
  readonly name: string;
  readonly money: number;
  readonly position: number;
  readonly ownedTileIds: readonly number[];
  readonly status: PlayerStatus;
  readonly isAI: boolean;
  readonly jailTurns: number;
  /** 持有的「出狱卡」数量 */
  readonly jailFreeCards: number;
  /** 道具背包（M8）；同 id 可重复 */
  readonly inventory: readonly ItemId[];
}
