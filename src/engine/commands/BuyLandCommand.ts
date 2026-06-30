import { CommandType } from "./CommandType";

export interface BuyLandCommand {
  type: typeof CommandType.BUY_LAND;

  playerId: number;

  tileId: number;
}