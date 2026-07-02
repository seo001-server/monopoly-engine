import { CommandType } from "./CommandType";

export interface SurrenderCommand {
  type: typeof CommandType.SURRENDER;

  playerId: number;
}
