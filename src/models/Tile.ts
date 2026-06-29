import type { TileType } from "../constants/TileType";

export interface Tile {

    id:number;

    name:string;

    type:TileType;

    ownerId?:number;

    price?:number;

    rent?:number;

    level?:number;

}