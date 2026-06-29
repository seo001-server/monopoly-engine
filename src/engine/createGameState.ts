import type { GameState } from "../models/GameState";

import { board } from "../data/board";

export function createGameState(): GameState {

    return {

        round:1,

        currentPlayerIndex:0,

        board,

        logs:[],

        players:[

            {

                id:1,

                name:"Player",

                money:5000,

                position:0,

                lands:[],

                isAI:false

            },

            {

                id:2,

                name:"AI",

                money:5000,

                position:0,

                lands:[],

                isAI:true

            }

        ]

    }

}