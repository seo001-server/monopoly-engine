import { CommandType } from "./CommandType";

export interface NextTurnCommand {
  type: typeof CommandType.NEXT_TURN;
}