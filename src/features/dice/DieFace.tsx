import "./DieFace.css";

export interface DieFaceProps {
  value: number;
  rolling?: boolean;
  landed?: boolean;
}

const PIP_POSITIONS: Readonly<
  Record<number, readonly string[]>
> = {
  1: ["center"],
  2: ["top-left", "bottom-right"],
  3: ["top-left", "center", "bottom-right"],
  4: ["top-left", "top-right", "bottom-left", "bottom-right"],
  5: ["top-left", "top-right", "center", "bottom-left", "bottom-right"],
  6: [
    "top-left",
    "top-right",
    "middle-left",
    "middle-right",
    "bottom-left",
    "bottom-right",
  ],
};

export function DieFace({
  value,
  rolling = false,
  landed = false,
}: DieFaceProps) {
  const face = Math.min(6, Math.max(1, value));
  const pips = PIP_POSITIONS[face] ?? PIP_POSITIONS[1];

  return (
    <div
      className={`die-face${rolling ? " die-face--rolling" : ""}${landed ? " die-face--landed" : ""}`}
      aria-label={`骰子 ${face} 点`}
    >
      {pips.map((position) => (
        <span
          key={position}
          className={`die-face__pip die-face__pip--${position}`}
        />
      ))}
    </div>
  );
}
