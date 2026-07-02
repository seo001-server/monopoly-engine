import { CommandType } from "./CommandType";

export interface PassStartCommand {
  type: typeof CommandType.PASS_START;
  playerId: number;
  times: number;
}
