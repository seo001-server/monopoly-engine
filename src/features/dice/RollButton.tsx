import { Phase } from "@/engine/domain/Phase";

export interface RollButtonProps {
  phase: Phase;
  gameOver: boolean;
  disabled?: boolean;
  onRoll: () => void;
}

export function RollButton({
  phase,
  gameOver,
  disabled = false,
  onRoll,
}: RollButtonProps) {
  return (
    <button
      type="button"
      className="roll-button"
      onClick={onRoll}
      disabled={
        disabled || phase !== Phase.WAIT_ROLL || gameOver
      }
    >
      掷骰子
    </button>
  );
}
