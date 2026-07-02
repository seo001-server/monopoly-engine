import { PHASE_LABELS } from "@/constants/game";

import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";

import { PlayerInfo } from "@/features/player/PlayerInfo";

import "./BoardCenterPanel.css";

export interface BoardCenterPanelProps {
  gameState: GameState;
  currentPlayer: Player;
}

export function BoardCenterPanel({
  gameState,
  currentPlayer,
}: BoardCenterPanelProps) {
  const phaseLabel =
    PHASE_LABELS[gameState.phase] ?? gameState.phase;

  return (
    <div className="board-center">
      <header className="board-center__header">
        <span className="board-center__round">
          第 {gameState.turn.round} 回合
        </span>
        <span className="board-center__phase">{phaseLabel}</span>
      </header>

      <PlayerInfo
        player={currentPlayer}
        gameState={gameState}
        isCurrent
        variant="center"
      />
    </div>
  );
}
