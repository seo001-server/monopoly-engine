import { PHASE_LABELS } from "@/constants/game";

import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";

import "./MoneyPanel.css";

export interface MoneyPanelProps {
  gameState: GameState;
  currentPlayer: Player;
}

export function MoneyPanel({
  gameState,
  currentPlayer,
}: MoneyPanelProps) {
  const phaseLabel =
    PHASE_LABELS[gameState.phase] ?? gameState.phase;

  return (
    <section className="money-panel">
      <div className="money-panel__row">
        <span className="money-panel__label">回合</span>
        <span className="money-panel__value">
          {gameState.turn.round}
        </span>
      </div>
      <div className="money-panel__row">
        <span className="money-panel__label">阶段</span>
        <span className="money-panel__value money-panel__phase">
          {phaseLabel}
        </span>
      </div>
      <div className="money-panel__row money-panel__row--highlight">
        <span className="money-panel__label">
          {currentPlayer.name} 现金
        </span>
        <span className="money-panel__money">
          ${currentPlayer.money}
        </span>
      </div>
      <div className="money-panel__bank">
        <span>银行库存</span>
        <span>
          房屋 {gameState.bank.housesRemaining} · 旅馆{" "}
          {gameState.bank.hotelsRemaining}
        </span>
      </div>
    </section>
  );
}
