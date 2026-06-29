import { createGameState } from "./engine/createGameState";

export default function Game() {

    const gameState = createGameState();

    return (

        <div>

            <h1>Richman Web</h1>

            <h2>Round {gameState.round}</h2>

            <hr />

            {gameState.players.map(player => (

                <div key={player.id}>

                    <h3>{player.name}</h3>

                    <div>Money: {player.money}</div>

                    <div>Position: {player.position}</div>

                    <hr />

                </div>

            ))}

        </div>

    );

}