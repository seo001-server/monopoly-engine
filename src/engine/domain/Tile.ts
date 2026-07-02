import type { TileType } from "@/constants/TileType";

import type { PlayerId } from "./Player";

export type TileId = number;

export type PropertyLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type PropertyGroup = string;

export interface Property {
  readonly price: number;
  readonly baseRent: number;
  readonly level: PropertyLevel;
  readonly ownerId: PlayerId | null;
  readonly mortgaged: boolean;
}

export interface Tile {
  readonly id: TileId;
  readonly name: string;
  readonly type: TileType;
  readonly property?: Property;
  readonly taxAmount?: number;
  readonly group?: PropertyGroup;
  /** 机场标识，同 id 的机场可互相直飞 */
  readonly airportId?: string;
}
