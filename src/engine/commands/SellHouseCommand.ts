import { CommandType } from "./CommandType";

export interface SellHouseCommand {
  type: typeof CommandType.SELL_HOUSE;

  playerId: number;

  tileId: number;
}
