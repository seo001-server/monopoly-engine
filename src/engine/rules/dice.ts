import type { GameContext } from "@/engine/GameContext";

import type { GameState } from "@/engine/domain/GameState";

export function rollDice(
  state: GameState,
  context: GameContext
): GameState {
  const first = context.random.nextInt(1, 6);
  const second = context.random.nextInt(1, 6);

  return {
    ...state,
    dice: {
      lastRoll: [first, second],
      isDouble: first === second,
      total: first + second,
    },
  };
}
