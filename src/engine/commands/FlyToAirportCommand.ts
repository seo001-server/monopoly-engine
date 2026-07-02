import type { CommandType } from "./CommandType";

export interface FlyToAirportCommand {
  type: typeof CommandType.FLY_TO_AIRPORT;
  playerId: number;
  fromTileId: number;
  toTileId: number;
}

export interface SkipAirportFlyCommand {
  type: typeof CommandType.SKIP_AIRPORT_FLY;
  playerId: number;
  tileId: number;
}
