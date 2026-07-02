import { DieFace } from "./DieFace";

import type { DiceState } from "@/engine/domain/Dice";

import "./DiceRollOverlay.css";

export interface DiceRollOverlayProps {
  faces: readonly [number, number];
  phase: "rolling" | "landed";
  result: DiceState | null;
}

export function DiceRollOverlay({
  faces,
  phase,
  result,
}: DiceRollOverlayProps) {
  const rolling = phase === "rolling";
  const landed = phase === "landed";

  return (
    <div
      className="dice-roll-overlay"
      role="status"
      aria-live="polite"
      aria-label={landed ? `掷出 ${result?.total ?? faces[0] + faces[1]} 点` : "骰子转动中"}
    >
      <div className="dice-roll-overlay__card">
        <p className="dice-roll-overlay__label">
          {rolling ? "掷骰中…" : "掷出点数"}
        </p>
        <div className="dice-roll-overlay__dice">
          <DieFace value={faces[0]} rolling={rolling} landed={landed} />
          <span className="dice-roll-overlay__plus">+</span>
          <DieFace value={faces[1]} rolling={rolling} landed={landed} />
        </div>
        {landed && result && (
          <div className="dice-roll-overlay__summary">
            <span className="dice-roll-overlay__total">
              合计 {result.total}
            </span>
            {result.isDouble && (
              <span className="dice-roll-overlay__double">双数！</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
