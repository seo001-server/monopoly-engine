import type { Tile } from "../models/Tile";
import { TileType } from "../constants/TileType";

export const board: Tile[] = [

    {
        id:0,
        name:"起点",
        type:TileType.Start
    },

    {
        id:1,
        name:"上海",
        type:TileType.Land,

        price:500,

        rent:50,

        level:0
    },

    {
        id:2,
        name:"机会",
        type:TileType.Chance
    },

    {
        id:3,
        name:"北京",

        type:TileType.Land,

        price:800,

        rent:80,

        level:0
    },

];