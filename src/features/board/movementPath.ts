import { calcMove } from "@/engine/rules/movement";

export function buildForwardStepPath(
  from: number,
  steps: number,
  boardSize: number
): number[] {
  if (steps <= 0) {
    return [];
  }

  const path: number[] = [];
  let current = from;

  for (let step = 0; step < steps; step += 1) {
    current = calcMove(current, 1, boardSize).position;
    path.push(current);
  }

  return path;
}

export function buildRingPath(
  from: number,
  to: number,
  boardSize: number
): number[] {
  if (from === to) {
    return [];
  }

  const path: number[] = [];
  let current = from;

  while (current !== to) {
    current = calcMove(current, 1, boardSize).position;
    path.push(current);

    if (path.length > boardSize) {
      break;
    }
  }

  return path;
}
