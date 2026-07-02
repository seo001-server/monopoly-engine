import { getCharacter } from "@/data/characters";

import type { Player } from "@/engine/domain/Player";

import "./PlayerToken.css";

export interface PlayerTokenProps {
  player: Player;
  size?: "sm" | "md" | "lg";
}

export function PlayerToken({
  player,
  size = "md",
}: PlayerTokenProps) {
  const character = getCharacter(player.characterId);

  return (
    <span
      className={`player-token player-token--${size}`}
      style={{ background: character.tokenColor }}
      title={player.name}
    >
      {player.name.charAt(0)}
    </span>
  );
}
