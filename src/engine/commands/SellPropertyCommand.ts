import { CommandType } from "./CommandType";

export interface SellPropertyCommand {
  type: typeof CommandType.SELL_PROPERTY;

  playerId: number;

  tileId: number;
}
