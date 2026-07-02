import type { Tile } from "./Tile";

export interface Board {
  readonly size: number;
  readonly tiles: readonly Tile[];
}
