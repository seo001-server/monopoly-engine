import { CommandType } from "./CommandType";

export interface LandEventCommand {
  type: typeof CommandType.LAND_EVENT;
  playerId: number;
  tileId: number;
}
