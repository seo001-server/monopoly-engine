import { Phase } from "@/engine/domain/Phase";

import type { GameState } from "@/engine/domain/GameState";
import type { Player } from "@/engine/domain/Player";
import type { CardPools } from "@/engine/domain/Card";

import { gameConfig } from "@/data/config";
import { defaultBoard } from "@/data/board";

import { PlayerStatus } from "@/engine/domain/Player";
import type { Logger } from "@/engine/services/Logger";
import type { Clock } from "@/engine/services/Clock";

import { assignPlayerStartPositions } from "@/engine/rules/playerStart";
import {
  applyCharactersToPlayers,
  resolveCharacterAssignments,
} from "@/engine/rules/character";
import type { CharacterByPlayerId } from "@/engine/rules/character";

import { createCardPools } from "@/data/cards";
import { SeededRandom } from "@/engine/services/SeededRandom";

export interface GameConfig {
  readonly seed?: number;
  readonly gameId?: string;
  readonly logger?: Logger;
  readonly clock?: Clock;
  readonly characterByPlayerId?: CharacterByPlayerId;
  /** 从存档恢复时使用，跳过 createGameState */
  readonly initialState?: GameState;
  /** 非法 Command 策略：throw（默认）或 warn（保持 state 不变） */
  readonly invalidCommandMode?: "throw" | "warn";
}

function createInitialCardPools(seed: number): CardPools {
  return createCardPools(new SeededRandom(seed));
}

const DEFAULT_PLAYER_SLOTS = [
  { isAI: false },
  { isAI: true },
  { isAI: true },
  { isAI: true },
] as const;

function createDefaultPlayers(
  characterByPlayerId: CharacterByPlayerId
): Player[] {
  return DEFAULT_PLAYER_SLOTS.map((slot, index) => {
    const id = index + 1;
    const characterId = characterByPlayerId[id]!;

    return {
      id,
      characterId,
      name: "",
      money: gameConfig.startingMoney,
      position: 0,
      ownedTileIds: [],
      status: PlayerStatus.Active,
      isAI: slot.isAI,
      jailTurns: 0,
      jailFreeCards: 0,
      inventory: [],
    };
  });
}

export function createGameState(config: GameConfig = {}): GameState {
  const seed = config.seed ?? 1;
  const board = defaultBoard;
  const characterByPlayerId = resolveCharacterAssignments(
    DEFAULT_PLAYER_SLOTS.length,
    config.characterByPlayerId
  );
  const basePlayers = applyCharactersToPlayers(
    createDefaultPlayers(characterByPlayerId),
    characterByPlayerId
  );

  if (basePlayers.length < gameConfig.minPlayers) {
    throw new Error(
      `At least ${gameConfig.minPlayers} players are required`
    );
  }

  return {
    id: config.gameId ?? `game-${seed}`,
    seed,
    version: 0,
    phase: Phase.WAIT_ROLL,
    turn: {
      round: 1,
      currentPlayerId: 1,
      consecutiveDoubles: 0,
    },
    board,
    bank: { ...gameConfig.bank },
    dice: null,
    cards: createInitialCardPools(seed),
    victory: null,
    logs: [],
    players: assignPlayerStartPositions(basePlayers, board.size),
  };
}

export function getCurrentPlayer(state: GameState): Player {
  const player = state.players.find(
    (entry) => entry.id === state.turn.currentPlayerId
  );

  if (!player) {
    throw new Error(
      `Player not found: ${state.turn.currentPlayerId}`
    );
  }

  return player;
}
