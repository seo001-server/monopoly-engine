import { CommandType } from "./CommandType";

export interface PayRentCommand {
  type: typeof CommandType.PAY_RENT;
  playerId: number;
  tileId: number;
}
