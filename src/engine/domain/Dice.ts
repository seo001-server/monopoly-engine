export interface DiceState {
  readonly lastRoll: readonly [number, number];
  readonly isDouble: boolean;
  readonly total: number;
}
