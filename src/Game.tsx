import { useState } from "react";

import { createGameState } from "./engine/createGameState";
import { nextPlayer } from "./engine/rules/turn";
import { getCurrentPlayer } from "./engine/rules/helpers";

export default function Game() {
  const [gameState, setGameState] = useState(() => createGameState());

  const currentPlayer = getCurrentPlayer(gameState);

  function handleNextTurn() {
    setGameState(nextPlayer(gameState));
  }

  return (
    <div style={{ padding: "24px" }}>
      <h1>🎲 Richman Web</h1>

      <hr />

      <h2>Round {gameState.round}</h2>

      <p>
        <strong>Current Player：</strong>
        {currentPlayer.name}
      </p>

      <hr />

      {gameState.players.map((player) => (
        <div key={player.id}>
          <h3>{player.name}</h3>

          <p>💰 Money：{player.money}</p>

          <p>📍 Position：{player.position}</p>

          <hr />
        </div>
      ))}

      <button onClick={handleNextTurn}>
        Next Turn
      </button>
    </div>
  );
}