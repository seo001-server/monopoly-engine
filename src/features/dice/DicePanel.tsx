import { DieFace } from "./DieFace";

import type { DiceState } from "@/engine/domain/Dice";

import "./DicePanel.css";

export interface DicePanelProps {
  dice: DiceState | null;
  faces?: readonly [number, number];
  rolling?: boolean;
  landed?: boolean;
}

export function DicePanel({
  dice,
  faces,
  rolling = false,
  landed = false,
}: DicePanelProps) {
  const displayFaces = faces ?? dice?.lastRoll ?? [null, null];
  const [first, second] = displayFaces;
  const showSummary = dice && !rolling;

  return (
    <section className="dice-panel">
      <h2 className="dice-panel__title">骰子</h2>
      <div className="dice-panel__dice">
        {first != null ? (
          <DieFace
            value={first}
            rolling={rolling}
            landed={landed}
          />
        ) : (
          <span className="dice-panel__placeholder">?</span>
        )}
        <span className="dice-panel__plus">+</span>
        {second != null ? (
          <DieFace
            value={second}
            rolling={rolling}
            landed={landed}
          />
        ) : (
          <span className="dice-panel__placeholder">?</span>
        )}
      </div>
      {showSummary && (
        <div className="dice-panel__summary">
          <span>合计: {dice.total}</span>
          {dice.isDouble && (
            <span className="dice-panel__double">双数!</span>
          )}
        </div>
      )}
      {rolling && (
        <p className="dice-panel__hint">骰子转动中…</p>
      )}
    </section>
  );
}
