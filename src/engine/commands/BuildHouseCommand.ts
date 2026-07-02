import { CommandType } from "./CommandType";

export interface BuildHouseCommand {
  type: typeof CommandType.BUILD_HOUSE;

  playerId: number;

  tileId: number;
}
