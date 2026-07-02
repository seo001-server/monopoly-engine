import type { CharacterId } from "@/data/characters";
import { CHARACTERS } from "@/data/characters";

import { assignCharactersForGame } from "@/engine/rules/character";
import type { CharacterByPlayerId } from "@/engine/rules/character";
import { SeededRandom } from "@/engine/services/SeededRandom";

import "./CharacterSelect.css";

export interface CharacterSelectProps {
  seed?: number;
  onStart: (assignments: CharacterByPlayerId) => void;
}

export function CharacterSelect({
  seed = 42,
  onStart,
}: CharacterSelectProps) {
  const handleSelect = (characterId: CharacterId) => {
    onStart(
      assignCharactersForGame(
        characterId,
        4,
        new SeededRandom(seed)
      )
    );
  };

  return (
    <div className="character-select">
      <header className="character-select__header">
        <h1 className="character-select__title">选择角色</h1>
        <p className="character-select__subtitle">
          大富翁3 经典十二人 · 点击角色即可开始，其余由电脑随机分配
        </p>
      </header>

      <div className="character-select__grid">
        {CHARACTERS.map((character) => (
          <button
            key={character.id}
            type="button"
            className="character-card"
            onClick={() => handleSelect(character.id)}
          >
            <span
              className="character-card__avatar"
              style={{ background: character.tokenColor }}
            >
              {character.name.charAt(0)}
            </span>
            <span className="character-card__name">
              {character.name}
            </span>
            <span className="character-card__meta">
              {character.gender} · {character.region}
            </span>
            <span className="character-card__title">
              {character.title}
            </span>
            <span className="character-card__quote">
              「{character.quote}」
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
