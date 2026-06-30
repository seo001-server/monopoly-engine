import { useEffect, useMemo, useState } from "react";

import { createGameEngine } from "./engine/createGameEngine";

import { CommandType } from "@/engine/commands";

import { getCurrentPlayer } from "@/engine/rules/helpers";

export default function Game() {

    const engine = useMemo(
        () => createGameEngine(),
        []
    );

    const [gameState, setGameState] = useState(
        engine.getState()
    );

    useEffect(() => {

        return engine.subscribe(setGameState);

    }, [engine]);

    const currentPlayer =
        getCurrentPlayer(gameState);

    function handleNextTurn() {

        engine.dispatch({

            type: CommandType.NEXT_TURN,

        });

    }
    function handleRollDice(){

        engine.dispatch({
    
            type:
    
            CommandType.ROLL_DICE
    
        });
    
    }

    return (

        <div style={{ padding: 24 }}>

            <h1>Richman Web</h1>

            <h2>

                Round {gameState.round}

            </h2>

            <h3>

                Current Player：

                {currentPlayer.name}

            </h3>

            <h2>

🎲

{

gameState.lastDice ??

"-"

}

</h2>

            <hr />

            {

                gameState.players.map(player => (

                    <div key={player.id}>

                        <h3>

                            {player.name}

                        </h3>

                        <div>

                            Money：

                            {player.money}

                        </div>

                        <div>

                            Position：

                            {player.position}

                        </div>

                        <hr />

                    </div>

                ))

            }

            <button

                onClick={handleNextTurn}

            >

                Next Turn

            </button>

            <button

            onClick={handleRollDice}

            >

            Roll Dice

            </button>

        </div>

    );

}