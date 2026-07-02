import type { CSSProperties } from "react";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

import { getCurrentPlayer } from "@/engine/rules/helpers";

import {
  getRingBoardLayout,
  getTileGridPosition,
} from "./boardLayout";
import { BoardCenterPanel } from "./BoardCenterPanel";
import { Tile } from "./Tile";

import type { VisualPositions } from "./Tile";

import "./Board.css";

export type { VisualPositions } from "./Tile";

export interface BoardProps {
  gameState: GameState;
  visualPositions?: VisualPositions;
}

function resolveDisplayPosition(
  playerId: PlayerId,
  enginePosition: number,
  visualPositions: VisualPositions
): number {
  return visualPositions.get(playerId) ?? enginePosition;
}

export function Board({
  gameState,
  visualPositions = new Map(),
}: BoardProps) {
  const currentPlayer = getCurrentPlayer(gameState);
  const activePosition = resolveDisplayPosition(
    currentPlayer.id,
    currentPlayer.position,
    visualPositions
  );
  const layout = getRingBoardLayout(gameState.board.size);
  const cellSize = "var(--board-cell-size)";
  const boardExtent = `calc(${layout.gridSide} * ${cellSize})`;

  return (
    <div className="board-viewport">
      <div className="board-viewport__inner">
        <div className="board">
        <div
          className="board__grid"
          style={{
            gridTemplateColumns: `repeat(${layout.gridSide}, ${cellSize})`,
            gridTemplateRows: `repeat(${layout.gridSide}, ${cellSize})`,
            width: boardExtent,
            height: boardExtent,
          } as CSSProperties}
        >
          {gameState.board.tiles.map((tile) => {
            const { row, col } = getTileGridPosition(
              tile.id,
              gameState.board.size
            );

            return (
              <div
                key={tile.id}
                className="board__cell"
                style={{
                  gridRow: row + 1,
                  gridColumn: col + 1,
                }}
              >
                <Tile
                  tile={tile}
                  players={gameState.players}
                  visualPositions={visualPositions}
                  isCurrentTile={tile.id === activePosition}
                />
              </div>
            );
          })}

          <div className="board__center">
            <BoardCenterPanel
              gameState={gameState}
              currentPlayer={currentPlayer}
            />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
