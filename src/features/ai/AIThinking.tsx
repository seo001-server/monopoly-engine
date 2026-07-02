import "./AIThinking.css";

export interface AIThinkingProps {
  playerName: string;
}

export function AIThinking({ playerName }: AIThinkingProps) {
  return (
    <div className="ai-thinking">
      <span className="ai-thinking__dot" />
      <span className="ai-thinking__dot" />
      <span className="ai-thinking__dot" />
      <span>{playerName} 思考中…</span>
    </div>
  );
}
