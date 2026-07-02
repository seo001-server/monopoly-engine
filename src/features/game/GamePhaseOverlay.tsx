import { Phase } from "@/engine/domain/Phase";
import { CommandType } from "@/engine/commands";

import type { GameEngine } from "@/engine/GameEngine";
import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";
import type { Tile } from "@/engine/domain/Tile";

import { calcRent } from "@/engine/rules/economy";

import { BuyDialog } from "@/features/land/BuyDialog";
import { AirportPanel } from "@/features/airport/AirportPanel";

import "./GamePhaseOverlay.css";

export interface GamePhaseOverlayProps {
  gameState: GameState;
  engine: GameEngine;
  currentPlayer: Player;
  currentTile: Tile;
}

export function GamePhaseOverlay({
  gameState,
  engine,
  currentPlayer,
  currentTile,
}: GamePhaseOverlayProps) {
  const phase = gameState.phase;

  if (gameState.victory !== null) {
    return null;
  }

  if (currentPlayer.isAI) {
    return null;
  }

  if (phase === Phase.BUY_DECISION) {
    return (
      <div className="phase-overlay">
        <div className="phase-overlay__backdrop" />
        <div className="phase-overlay__dialog">
          <BuyDialog
            gameState={gameState}
            player={currentPlayer}
            tile={currentTile}
            onBuy={() =>
              engine.dispatch({
                type: CommandType.BUY_LAND,
                playerId: currentPlayer.id,
                tileId: currentPlayer.position,
              })
            }
            onDecline={() =>
              engine.dispatch({
                type: CommandType.DECLINE_BUY,
                playerId: currentPlayer.id,
                tileId: currentPlayer.position,
              })
            }
          />
        </div>
      </div>
    );
  }

  if (phase === Phase.AIRPORT_SELECT) {
    return (
      <div className="phase-overlay">
        <div className="phase-overlay__backdrop" />
        <div className="phase-overlay__dialog">
          <AirportPanel
            gameState={gameState}
            engine={engine}
            player={currentPlayer}
            currentTile={currentTile}
          />
        </div>
      </div>
    );
  }

  if (phase === Phase.PAY_RENT) {
    return (
      <div className="phase-overlay">
        <div className="phase-overlay__backdrop" />
        <div className="phase-overlay__dialog">
          <div className="phase-overlay__rent">
            <h3 className="phase-overlay__rent-title">
              支付租金
            </h3>
            <p>
              你停留在{" "}
              <strong>{currentTile.name}</strong>
              ，需支付租金 $
              {calcRent(
                gameState,
                currentTile,
                gameState.dice?.total
              )}
            </p>
            <button
              type="button"
              onClick={() =>
                engine.dispatch({
                  type: CommandType.PAY_RENT,
                  playerId: currentPlayer.id,
                  tileId: currentPlayer.position,
                })
              }
            >
              支付 $
              {calcRent(
                gameState,
                currentTile,
                gameState.dice?.total
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
