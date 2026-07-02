import { useCallback, useEffect, useRef, useState } from "react";

import { buildRingPath } from "@/features/board/movementPath";

import type { GameState } from "@/engine/domain/GameState";
import type { PlayerId } from "@/engine/domain/Player";

const STEP_MS = 180;

export type VisualPositions = ReadonlyMap<PlayerId, number>;

interface PendingMove {
  readonly playerId: PlayerId;
  readonly from: number;
  readonly to: number;
  readonly path: number[];
}

export interface UsePlayerMovementAnimationOptions {
  /** 为 true 时只记录待移动路径，等骰子动画结束后再开始走格 */
  readonly paused: boolean;
}

export interface UsePlayerMovementAnimationResult {
  readonly visualPositions: VisualPositions;
  readonly isAnimating: boolean;
}

export function usePlayerMovementAnimation(
  gameState: GameState,
  options: UsePlayerMovementAnimationOptions
): UsePlayerMovementAnimationResult {
  const { paused } = options;
  const [visualPositions, setVisualPositions] =
    useState<VisualPositions>(new Map());
  const [isAnimating, setIsAnimating] = useState(false);
  const prevStateRef = useRef<GameState | null>(null);
  const pendingMoveRef = useRef<PendingMove | null>(null);
  const animatingRef = useRef(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  const clearStepTimer = useCallback(() => {
    if (timeoutRef.current !== undefined) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
  }, []);

  const runPath = useCallback(
    (move: PendingMove) => {
      clearStepTimer();

      if (move.path.length === 0) {
        setVisualPositions(new Map());
        setIsAnimating(false);
        animatingRef.current = false;
        return;
      }

      animatingRef.current = true;
      setIsAnimating(true);
      setVisualPositions(new Map([[move.playerId, move.from]]));

      let index = 0;

      const step = () => {
        if (index >= move.path.length) {
          setVisualPositions(new Map());
          setIsAnimating(false);
          animatingRef.current = false;
          timeoutRef.current = undefined;
          return;
        }

        setVisualPositions(
          new Map([[move.playerId, move.path[index]!]])
        );
        index += 1;
        timeoutRef.current = window.setTimeout(step, STEP_MS);
      };

      timeoutRef.current = window.setTimeout(step, STEP_MS);
    },
    [clearStepTimer]
  );

  useEffect(() => {
    return () => {
      clearStepTimer();
    };
  }, [clearStepTimer]);

  useEffect(() => {
    prevStateRef.current = null;
    pendingMoveRef.current = null;
    animatingRef.current = false;
    setIsAnimating(false);
    setVisualPositions(new Map());
  }, [gameState.id]);

  useEffect(() => {
    const previous = prevStateRef.current;
    prevStateRef.current = gameState;

    if (!previous || animatingRef.current) {
      return;
    }

    const movedPlayers = gameState.players.flatMap((player) => {
      const previousPlayer = previous.players.find(
        (entry) => entry.id === player.id
      );

      if (
        !previousPlayer ||
        previousPlayer.position === player.position
      ) {
        return [];
      }

      return [
        {
          playerId: player.id,
          from: previousPlayer.position,
          to: player.position,
        },
      ];
    });

    if (movedPlayers.length === 0) {
      return;
    }

    const { playerId, from, to } = movedPlayers[0]!;
    const path = buildRingPath(from, to, gameState.board.size);
    const move: PendingMove = { playerId, from, to, path };

    if (path.length === 0) {
      return;
    }

    pendingMoveRef.current = move;
    setVisualPositions(new Map([[playerId, from]]));

    if (!paused) {
      pendingMoveRef.current = null;
      runPath(move);
    }
  }, [gameState, paused, runPath]);

  useEffect(() => {
    if (paused || animatingRef.current) {
      return;
    }

    const pending = pendingMoveRef.current;

    if (!pending) {
      return;
    }

    pendingMoveRef.current = null;
    runPath(pending);
  }, [paused, runPath]);

  return {
    visualPositions,
    isAnimating,
  };
}
