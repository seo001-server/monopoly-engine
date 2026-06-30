import { CommandType } from "./CommandType";

export interface MovePlayerCommand {
  type: typeof CommandType.MOVE_PLAYER;

  playerId: number;

  steps: number;
}