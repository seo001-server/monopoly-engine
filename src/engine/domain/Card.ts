import type { CardId } from "./ids";
import type { TileId } from "./Tile";

export const CardType = {
  Chance: "Chance",
  Community: "Community",
} as const;

export type CardType =
  (typeof CardType)[keyof typeof CardType];

export type CardEffect =
  | { readonly kind: "MOVE"; readonly steps: number }
  | { readonly kind: "MOVE_TO"; readonly tileId: TileId }
  | { readonly kind: "PAY"; readonly amount: number }
  | { readonly kind: "RECEIVE"; readonly amount: number }
  | {
      /** 向每位其他玩家各收取 perPlayer 金额 */
      readonly kind: "COLLECT_FROM_EACH";
      readonly perPlayer: number;
    }
  | { readonly kind: "JAIL" }
  | { readonly kind: "GET_OUT_OF_JAIL" }
  | {
      readonly kind: "REPAIRS";
      readonly perHouse: number;
      readonly perHotel: number;
    };

export interface Card {
  readonly id: CardId;
  readonly type: CardType;
  readonly title: string;
  readonly description: string;
  readonly effect: CardEffect;
}

export interface CardPools {
  readonly chance: readonly CardId[];
  readonly community: readonly CardId[];
  readonly chanceDiscard: readonly CardId[];
  readonly communityDiscard: readonly CardId[];
}
