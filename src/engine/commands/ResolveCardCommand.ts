import { CommandType } from "./CommandType";

export interface ResolveCardCommand {
  type: typeof CommandType.RESOLVE_CARD;
  playerId: number;
  tileId: number;
}
