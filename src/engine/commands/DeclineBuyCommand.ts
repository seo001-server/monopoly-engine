import { CommandType } from "./CommandType";

export interface DeclineBuyCommand {
  type: typeof CommandType.DECLINE_BUY;
  playerId: number;
  tileId: number;
}
