import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";
import type { Tile } from "@/engine/domain/Tile";

import { CommandType } from "@/engine/commands";
import type { GameEngine } from "@/engine/GameEngine";

import {
  canAffordAirportFly,
  getAirportFlyFee,
  getFlyTargets,
} from "@/engine/rules/airport";

import "./AirportPanel.css";

export interface AirportPanelProps {
  gameState: GameState;
  engine: GameEngine;
  player: Player;
  currentTile: Tile;
}

export function AirportPanel({
  gameState,
  engine,
  player,
  currentTile,
}: AirportPanelProps) {
  const destinations = getFlyTargets(
    gameState,
    currentTile.id
  );
  const fee = getAirportFlyFee();
  const canAfford = canAffordAirportFly(
    gameState,
    player.id
  );

  return (
    <div className="airport-panel">
      <h3 className="airport-panel__title">
        {currentTile.name}
      </h3>
      <p className="airport-panel__hint">
        选择要飞往的机场（机票 ${fee}）
      </p>
      {!canAfford && (
        <p className="airport-panel__warn">
          现金不足，无法购买机票
        </p>
      )}
      <div className="airport-panel__actions">
        {destinations.map((airport) => (
          <button
            key={airport.id}
            type="button"
            disabled={!canAfford}
            onClick={() =>
              engine.dispatch({
                type: CommandType.FLY_TO_AIRPORT,
                playerId: player.id,
                fromTileId: currentTile.id,
                toTileId: airport.id,
              })
            }
          >
            飞往 {airport.name}（${fee}）
          </button>
        ))}
        <button
          type="button"
          className="btn-secondary"
          onClick={() =>
            engine.dispatch({
              type: CommandType.SKIP_AIRPORT_FLY,
              playerId: player.id,
              tileId: currentTile.id,
            })
          }
        >
          不飞行
        </button>
      </div>
    </div>
  );
}
