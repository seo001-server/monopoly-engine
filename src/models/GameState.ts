import type { Player } from "./Player";
import type { Tile } from "./Tile";

export interface GameState {

    round:number;

    currentPlayerIndex:number;

    players:Player[];

    board:Tile[];

    logs:string[];

}