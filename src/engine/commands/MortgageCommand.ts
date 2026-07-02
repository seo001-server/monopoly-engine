import { CommandType } from "./CommandType";

export interface MortgageCommand {
  type: typeof CommandType.MORTGAGE;

  playerId: number;

  tileId: number;
}
