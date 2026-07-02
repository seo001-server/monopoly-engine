import { CommandType } from "./CommandType";

export interface PayJailFineCommand {
  type: typeof CommandType.PAY_JAIL_FINE;

  playerId: number;
}
