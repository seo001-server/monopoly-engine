import { Phase } from "@/engine/domain/Phase";
import { CommandType } from "@/engine/commands";

import type { GameEngine } from "@/engine/GameEngine";
import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";

import {
  canBuildHouse,
  canBuildHotel,
  canMortgage,
  canSellHouse,
  canUnmortgage,
} from "@/engine/rules/property";

import "./PropertyActions.css";

export interface PropertyActionsProps {
  gameState: GameState;
  engine: GameEngine;
  player: Player;
  embedded?: boolean;
}

export function PropertyActions({
  gameState,
  engine,
  player,
  embedded = false,
}: PropertyActionsProps) {
  const canManage =
    gameState.phase === Phase.END_TURN ||
    gameState.phase === Phase.WAIT_ROLL;

  if (
    !canManage ||
    player.id !== gameState.turn.currentPlayerId ||
    player.ownedTileIds.length === 0
  ) {
    if (!embedded) {
      return null;
    }

    return (
      <section className="property-actions">
        <h3 className="property-actions__title">
          地产管理
        </h3>
        <p className="property-actions__empty">
          当前没有可操作的地产
        </p>
      </section>
    );
  }

  return (
    <section className="property-actions">
      <h3 className="property-actions__title">
        地产管理
      </h3>
      <div className="property-actions__list">
        {player.ownedTileIds.map((tileId) => {
          const tile = gameState.board.tiles[tileId]!;

          return (
            <div
              key={tileId}
              className="property-actions__item"
            >
              <span className="property-actions__name">
                {tile.name}
              </span>
              <div className="property-actions__buttons">
                {(canBuildHouse(
                  gameState,
                  player.id,
                  tileId
                ) ||
                  canBuildHotel(
                    gameState,
                    player.id,
                    tileId
                  )) && (
                  <button
                    type="button"
                    onClick={() =>
                      engine.dispatch({
                        type: CommandType.BUILD_HOUSE,
                        playerId: player.id,
                        tileId,
                      })
                    }
                  >
                    {canBuildHotel(
                      gameState,
                      player.id,
                      tileId
                    )
                      ? "盖旅馆"
                      : "盖房"}
                  </button>
                )}
                {canSellHouse(
                  gameState,
                  player.id,
                  tileId
                ) && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      engine.dispatch({
                        type: CommandType.SELL_HOUSE,
                        playerId: player.id,
                        tileId,
                      })
                    }
                  >
                    {tile.property?.level === 5
                      ? "卖旅馆"
                      : "拆房"}
                  </button>
                )}
                {(canMortgage(
                  gameState,
                  player.id,
                  tileId
                ) ||
                  canUnmortgage(
                    gameState,
                    player.id,
                    tileId
                  )) && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      engine.dispatch({
                        type: CommandType.MORTGAGE,
                        playerId: player.id,
                        tileId,
                      })
                    }
                  >
                    {tile.property?.mortgaged
                      ? "赎回"
                      : "抵押"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
