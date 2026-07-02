import { useState } from "react";

import { CharacterSelect } from "@/features/character";
import { GamePage } from "@/features/game/GamePage";

import type { CharacterByPlayerId } from "@/engine/rules/character";

const DEFAULT_SEED = 42;

export default function App() {
  const [characterByPlayerId, setCharacterByPlayerId] =
    useState<CharacterByPlayerId | null>(null);

  if (!characterByPlayerId) {
    return (
      <CharacterSelect
        seed={DEFAULT_SEED}
        onStart={setCharacterByPlayerId}
      />
    );
  }

  return (
    <GamePage
      seed={DEFAULT_SEED}
      characterByPlayerId={characterByPlayerId}
    />
  );
}
