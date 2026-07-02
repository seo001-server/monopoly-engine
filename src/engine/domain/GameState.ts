import type { Board } from "./Board";
import type { CardPools } from "./Card";
import type { DiceState } from "./Dice";
import type { GameLogEntry } from "./GameLog";
import type { GameId } from "./ids";
import type { Phase } from "./Phase";
import type { Player } from "./Player";
import type { Turn } from "./Turn";
import type { Bank } from "./Bank";
import type { Victory } from "./Victory";

export interface GameState {
  readonly id: GameId;
  readonly seed: number;
  readonly version: number;
  readonly phase: Phase;
  readonly turn: Turn;
  readonly board: Board;
  readonly players: readonly Player[];
  readonly bank: Bank;
  readonly dice: DiceState | null;
  readonly cards: CardPools;
  readonly victory: Victory | null;
  readonly logs: readonly GameLogEntry[];
}
