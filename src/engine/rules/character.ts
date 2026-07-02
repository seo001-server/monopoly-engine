import type { CharacterId } from "@/data/characters";
import {
  CHARACTERS,
  DEFAULT_CHARACTER_IDS,
  getCharacter,
} from "@/data/characters";

import type { Player, PlayerId } from "@/engine/domain/Player";
import type { RandomService } from "@/engine/services/RandomService";

export type CharacterByPlayerId = Readonly<
  Record<PlayerId, CharacterId>
>;

function shuffleCharacterIds(
  ids: readonly CharacterId[],
  random: RandomService
): CharacterId[] {
  const deck = [...ids];

  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = random.nextInt(0, index);
    const current = deck[index]!;
    deck[index] = deck[swapIndex]!;
    deck[swapIndex] = current;
  }

  return deck;
}

/** 人类选角后，为其余 AI 玩家随机分配不重复角色（由 seed 决定） */
export function assignCharactersForGame(
  humanCharacterId: CharacterId,
  playerCount: number,
  random: RandomService
): CharacterByPlayerId {
  const pool = CHARACTERS.map(
    (character) => character.id
  ).filter((id) => id !== humanCharacterId);

  if (playerCount - 1 > pool.length) {
    throw new Error(
      "Not enough characters for the requested player count"
    );
  }

  const shuffled = shuffleCharacterIds(pool, random);
  const assignments: Partial<Record<PlayerId, CharacterId>> = {
    1: humanCharacterId,
  };

  for (let index = 1; index < playerCount; index += 1) {
    assignments[(index + 1) as PlayerId] = shuffled[index - 1]!;
  }

  return assignments as CharacterByPlayerId;
}

export function resolveCharacterAssignments(
  playerCount: number,
  characterByPlayerId?: Partial<CharacterByPlayerId>
): CharacterByPlayerId {
  const assignments: Partial<Record<PlayerId, CharacterId>> = {};

  for (let index = 0; index < playerCount; index += 1) {
    const playerId = (index + 1) as PlayerId;
    assignments[playerId] =
      characterByPlayerId?.[playerId] ??
      DEFAULT_CHARACTER_IDS[index]!;
  }

  return assignments as CharacterByPlayerId;
}

export function applyCharactersToPlayers(
  players: readonly Player[],
  characterByPlayerId: CharacterByPlayerId
): Player[] {
  return players.map((player) => {
    const characterId = characterByPlayerId[player.id];

    if (!characterId) {
      throw new Error(
        `Missing character assignment for player ${player.id}`
      );
    }

    const character = getCharacter(characterId);

    return {
      ...player,
      characterId,
      name: character.name,
    };
  });
}
