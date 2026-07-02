import "./InteractionBlocker.css";

export interface InteractionBlockerProps {
  active: boolean;
}

export function InteractionBlocker({ active }: InteractionBlockerProps) {
  if (!active) {
    return null;
  }

  return (
    <div
      className="interaction-blocker"
      aria-hidden="true"
      aria-label="动画进行中"
    />
  );
}
