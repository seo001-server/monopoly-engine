import { useEffect, useMemo } from "react";

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { PlayerStatus } from "@/engine/domain/Player";
import { getCurrentPlayer } from "@/engine/rules/helpers";
import { GreedyAI } from "@/simulator/GreedyAI";

import type { AIAgent } from "@/simulator/AIAgent";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { GameState } from "@/engine/domain/GameState";

export interface UseAIAutoPlayOptions {
  readonly enabled?: boolean;
  readonly thinkDelayMs?: number;
  readonly agent?: AIAgent;
  readonly isBlocked?: boolean;
}

const DEFAULT_THINK_DELAY_MS = 450;

export function useAIAutoPlay(
  engine: GameEngineExtended,
  gameState: GameState,
  options: UseAIAutoPlayOptions = {}
): void {
  const enabled = options.enabled ?? true;
  const isBlocked = options.isBlocked ?? false;
  const thinkDelayMs = options.thinkDelayMs ?? DEFAULT_THINK_DELAY_MS;
  const agent = useMemo(
    () => options.agent ?? new GreedyAI(),
    [options.agent]
  );

  useEffect(() => {
    if (!enabled || isBlocked) {
      return;
    }

    if (gameState.victory !== null || gameState.phase === Phase.GAME_OVER) {
      return;
    }

    const player = getCurrentPlayer(gameState);

    if (!player.isAI) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (player.status !== PlayerStatus.Active) {
        engine.dispatch({ type: CommandType.NEXT_TURN });
        return;
      }

      const legalCommands = engine.getLegalCommands();

      if (legalCommands.length === 0) {
        return;
      }

      engine.dispatch(agent.decide(engine.getState(), legalCommands));
    }, thinkDelayMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    agent,
    enabled,
    engine,
    gameState,
    isBlocked,
    thinkDelayMs,
  ]);
}
