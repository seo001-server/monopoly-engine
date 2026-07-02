import { TileType } from "@/constants/TileType";

import type { Board } from "@/engine/domain/Board";
import type { Tile } from "@/engine/domain/Tile";

import { gameConfig } from "./config";

/** 44 格口字形世界地图 */
export const DEFAULT_BOARD_SIZE = gameConfig.boardSize;

export const WORLD_AIRPORT_TILE_IDS = [9, 25, 38] as const;

function land(
  id: number,
  name: string,
  group: string,
  price: number,
  baseRent: number
): Tile {
  return {
    id,
    name,
    type: TileType.Land,
    group,
    property: {
      price,
      baseRent,
      level: 0,
      ownerId: null,
      mortgaged: false,
    },
  };
}

function airportTile(
  name: string,
  airportId: string
): Omit<Tile, "id"> {
  return {
    name,
    type: TileType.Airport,
    airportId,
  };
}

const LAND_GROUPS: readonly {
  readonly group: string;
  readonly names: readonly string[];
  readonly price: number;
  readonly baseRent: number;
}[] = [
  {
    group: "brown",
    names: ["开罗", "伊斯坦布尔", "莫斯科"],
    price: 600,
    baseRent: 60,
  },
  {
    group: "lightblue",
    names: ["伦敦", "巴黎", "柏林", "罗马"],
    price: 900,
    baseRent: 90,
  },
  {
    group: "pink",
    names: ["纽约", "洛杉矶", "芝加哥", "华盛顿"],
    price: 1200,
    baseRent: 120,
  },
  {
    group: "orange",
    names: ["东京", "首尔", "曼谷", "新加坡"],
    price: 1500,
    baseRent: 150,
  },
  {
    group: "red",
    names: ["悉尼", "墨尔本", "奥克兰"],
    price: 1800,
    baseRent: 180,
  },
  {
    group: "yellow",
    names: ["迪拜", "利雅得", "约翰内斯堡"],
    price: 2100,
    baseRent: 210,
  },
  {
    group: "green",
    names: ["上海", "北京", "深圳", "香港"],
    price: 2400,
    baseRent: 240,
  },
  {
    group: "darkblue",
    names: ["曼哈顿", "伦敦金融城"],
    price: 3000,
    baseRent: 300,
  },
];

const station = (
  name: string,
  price = 2000,
  baseRent = 250
): Omit<Tile, "id"> => ({
  name,
  type: TileType.Station,
  group: "station",
  property: {
    price,
    baseRent,
    level: 0,
    ownerId: null,
    mortgaged: false,
  },
});

/** 44 格口字形环线图特殊格 */
const SPECIAL_TILES: Readonly<
  Record<number, Omit<Tile, "id"> & { readonly id?: never }>
> = {
  0: { name: "起点", type: TileType.Start },
  3: station("北京站"),
  6: { name: "机会", type: TileType.Chance },
  9: airportTile("首都机场", "pek"),
  11: { name: "进监狱", type: TileType.GoToJail },
  14: { name: "命运", type: TileType.Community },
  17: station("上海站"),
  18: { name: "商店", type: TileType.Shop },
  20: { name: "交易所", type: TileType.StockExchange },
  22: { name: "监狱", type: TileType.Jail },
  25: airportTile("浦东机场", "pvg"),
  28: { name: "黑市", type: TileType.BlackMarket },
  30: { name: "所得税", type: TileType.Tax, taxAmount: 500 },
  33: { name: "免费停车", type: TileType.FreeParking },
  38: airportTile("白云机场", "can"),
  41: { name: "命运", type: TileType.Community },
};

function nextLandTemplate(index: number) {
  let remaining = index;

  for (const group of LAND_GROUPS) {
    if (remaining < group.names.length) {
      return {
        group: group.group,
        name: group.names[remaining]!,
        price: group.price,
        baseRent: group.baseRent,
      };
    }

    remaining -= group.names.length;
  }

  const last = LAND_GROUPS[LAND_GROUPS.length - 1]!;

  return {
    group: last.group,
    name: `${last.names[0] ?? "地块"} ${index + 1}`,
    price: last.price,
    baseRent: last.baseRent,
  };
}

function buildTiles(size: number): Tile[] {
  const tiles: Tile[] = [];
  let landIndex = 0;

  for (let id = 0; id < size; id++) {
    const special = SPECIAL_TILES[id];

    if (special) {
      tiles.push({ id, ...special });
      continue;
    }

    const template = nextLandTemplate(landIndex);
    landIndex += 1;
    tiles.push(
      land(
        id,
        template.name,
        template.group,
        template.price,
        template.baseRent
      )
    );
  }

  return tiles;
}

const tiles = buildTiles(DEFAULT_BOARD_SIZE);

export const defaultBoard: Board = {
  size: tiles.length,
  tiles,
};

export function getAirportTilesFromBoard(
  board: Board = defaultBoard
): readonly Tile[] {
  return board.tiles.filter(
    (tile) => tile.type === TileType.Airport
  );
}

/** @deprecated 使用 WORLD_AIRPORT_TILE_IDS */
export const MAINLAND_AIRPORT_TILE_IDS = WORLD_AIRPORT_TILE_IDS;
