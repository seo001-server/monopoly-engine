import { useCallback, useEffect, useRef, useState } from "react";

import { CommandType } from "@/engine/commands";
import { Phase } from "@/engine/domain/Phase";
import { getCurrentPlayer } from "@/engine/rules/helpers";

import type { DiceState } from "@/engine/domain/Dice";
import type { GameEngineExtended } from "@/engine/GameEngineExtended";
import type { GameState } from "@/engine/domain/GameState";

const ROLL_DURATION_MS = 900;
const FACE_TICK_MS = 70;
const LANDED_HOLD_MS = 550;

export type DiceRollPhase = "idle" | "rolling" | "landed";

function randomFace(): number {
  return 1 + Math.floor(Math.random() * 6);
}

export interface UseDiceRollResult {
  readonly canRoll: boolean;
  readonly phase: DiceRollPhase;
  readonly faces: readonly [number, number];
  readonly result: DiceState | null;
  readonly isAnimating: boolean;
  startRoll: () => void;
}

export function useDiceRoll(
  engine: GameEngineExtended,
  gameState: GameState
): UseDiceRollResult {
  const [phase, setPhase] = useState<DiceRollPhase>("idle");
  const [faces, setFaces] = useState<readonly [number, number]>([1, 1]);
  const [result, setResult] = useState<DiceState | null>(null);
  const tickRef = useRef<number | undefined>(undefined);
  const rollTimeoutRef = useRef<number | undefined>(undefined);
  const landTimeoutRef = useRef<number | undefined>(undefined);

  const player = getCurrentPlayer(gameState);
  const canRoll =
    gameState.phase === Phase.WAIT_ROLL &&
    gameState.victory === null &&
    !player.isAI;

  const clearTimers = useCallback(() => {
    if (tickRef.current !== undefined) {
      window.clearInterval(tickRef.current);
      tickRef.current = undefined;
    }

    if (rollTimeoutRef.current !== undefined) {
      window.clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = undefined;
    }

    if (landTimeoutRef.current !== undefined) {
      window.clearTimeout(landTimeoutRef.current);
      landTimeoutRef.current = undefined;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const startRoll = useCallback(() => {
    if (!canRoll || phase === "rolling") {
      return;
    }

    clearTimers();
    setPhase("rolling");
    setResult(null);
    setFaces([randomFace(), randomFace()]);

    tickRef.current = window.setInterval(() => {
      setFaces([randomFace(), randomFace()]);
    }, FACE_TICK_MS);

    rollTimeoutRef.current = window.setTimeout(() => {
      if (tickRef.current !== undefined) {
        window.clearInterval(tickRef.current);
        tickRef.current = undefined;
      }

      engine.dispatch({ type: CommandType.ROLL_DICE });

      const dice = engine.getState().dice;

      if (!dice) {
        setPhase("idle");
        return;
      }

      setFaces(dice.lastRoll);
      setResult(dice);
      setPhase("landed");

      landTimeoutRef.current = window.setTimeout(() => {
        setPhase("idle");
      }, LANDED_HOLD_MS);
    }, ROLL_DURATION_MS);
  }, [canRoll, clearTimers, engine, phase]);

  return {
    canRoll,
    phase,
    faces,
    result,
    isAnimating: phase !== "idle",
    startRoll,
  };
}
