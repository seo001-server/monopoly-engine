import { PlayerStatus } from "@/engine/domain/Player";

import { getCharacter } from "@/data/characters";

import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";

import { AIStatus } from "@/features/ai/AIStatus";

import { PlayerToken } from "./PlayerToken";

import "./PlayerInfo.css";

export interface PlayerInfoProps {
  player: Player;
  gameState: GameState;
  isCurrent: boolean;
  variant?: "default" | "center";
}

export function PlayerInfo({
  player,
  gameState,
  isCurrent,
  variant = "default",
}: PlayerInfoProps) {
  const isBankrupt =
    player.status === PlayerStatus.Bankrupt;
  const character = getCharacter(player.characterId);
  const showTurnBadge =
    isCurrent && variant === "default";

  return (
    <div
      className={`player-info player-info--${variant}${isCurrent ? " player-info--current" : ""}${isBankrupt ? " player-info--bankrupt" : ""}`}
    >
      <div className="player-info__header">
        <PlayerToken
          player={player}
          size={variant === "center" ? "lg" : "sm"}
        />
        <div className="player-info__meta">
          <span className="player-info__name">
            {player.name}
            {showTurnBadge && (
              <span className="player-info__turn-badge">
                当前
              </span>
            )}
          </span>
          <span className="player-info__title">
            {character.title} · {character.region}
          </span>
          {player.isAI && <AIStatus />}
        </div>
        <span className="player-info__money">
          ${player.money}
        </span>
      </div>

      <div className="player-info__details">
        <span>位置: {player.position}</span>
        {player.jailTurns > 0 && (
          <span className="player-info__jail">
            监狱 ({player.jailTurns} 回合)
          </span>
        )}
      </div>

      {player.ownedTileIds.length > 0 && (
        <div className="player-info__properties">
          {player.ownedTileIds.map((tileId) => {
            const tile = gameState.board.tiles[tileId];
            const level = tile.property?.level ?? 0;
            const mortgaged = tile.property?.mortgaged;

            return (
              <span
                key={tileId}
                className="player-info__property-tag"
              >
                {tile.name}
                {level > 0 && ` ×${level}`}
                {mortgaged && " [抵]"}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
