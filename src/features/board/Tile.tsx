import { GROUP_COLORS, TILE_TYPE_COLORS } from "@/constants/colors";

import type { Tile } from "@/engine/domain/Tile";
import type { Player } from "@/engine/domain/Player";

import { PlayerToken } from "@/features/player/PlayerToken";

import "./Board.css";

export type VisualPositions = ReadonlyMap<number, number>;

export interface TileProps {
  tile: Tile;
  players: readonly Player[];
  visualPositions?: VisualPositions;
  isCurrentTile: boolean;
}

function getDisplayPosition(
  player: Player,
  visualPositions: VisualPositions
): number {
  return visualPositions.get(player.id) ?? player.position;
}

function isPlayerOnTile(
  player: Player,
  tileId: number,
  visualPositions: VisualPositions
): boolean {
  return getDisplayPosition(player, visualPositions) === tileId;
}

function resolveTileColor(tile: Tile): string {
  if (tile.group && GROUP_COLORS[tile.group]) {
    return GROUP_COLORS[tile.group]!;
  }

  return TILE_TYPE_COLORS[tile.type] ?? "#888";
}

function formatLevel(level: number): string {
  if (level >= 5) {
    return "🏨";
  }

  if (level > 0) {
    return "🏠".repeat(level);
  }

  return "";
}

export function Tile({
  tile,
  players,
  visualPositions = new Map(),
  isCurrentTile,
}: TileProps) {
  const headerColor = resolveTileColor(tile);
  const occupants = players.filter((player) =>
    isPlayerOnTile(player, tile.id, visualPositions)
  );
  const owner = tile.property?.ownerId;
  const level = tile.property?.level ?? 0;

  return (
    <div
      className={`board-tile${isCurrentTile ? " board-tile--active" : ""}${tile.property?.mortgaged ? " board-tile--mortgaged" : ""}`}
      title={tile.name}
    >
      {tile.property && (
        <div
          className="board-tile__header"
          style={{ background: headerColor }}
        />
      )}

      <div className="board-tile__body">
        <span className="board-tile__name">{tile.name}</span>

        {tile.property && (
          <span className="board-tile__price">
            ${tile.property.price}
          </span>
        )}

        {level > 0 && (
          <span className="board-tile__buildings">
            {formatLevel(level)}
          </span>
        )}

        {owner != null && (
          <span className="board-tile__owner">P{owner}</span>
        )}
      </div>

      {occupants.length > 0 && (
        <div className="board-tile__tokens">
          {occupants.map((player) => (
            <PlayerToken
              key={player.id}
              player={player}
              size="md"
            />
          ))}
        </div>
      )}
    </div>
  );
}
