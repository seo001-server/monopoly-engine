import type { Victory } from "@/engine/domain/Victory";
import type { Player } from "@/engine/domain/Player";

import "./VictoryBanner.css";

export interface VictoryBannerProps {
  victory: Victory;
  players: readonly Player[];
}

export function VictoryBanner({
  victory,
  players,
}: VictoryBannerProps) {
  const winner = players.find(
    (player) => player.id === victory.winnerId
  );

  return (
    <div className="victory-banner">
      <h2 className="victory-banner__title">游戏结束</h2>
      <p className="victory-banner__winner">
        胜者: {winner?.name ?? `#${victory.winnerId}`}
      </p>
      <p className="victory-banner__reason">
        原因: {victory.reason}
      </p>
    </div>
  );
}
