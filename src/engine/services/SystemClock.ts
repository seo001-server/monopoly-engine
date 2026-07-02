import type { Clock } from "./Clock";

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }
}

export class FixedClock implements Clock {
  private readonly fixedTime: number;

  constructor(fixedTime: number) {
    this.fixedTime = fixedTime;
  }

  now(): number {
    return this.fixedTime;
  }
}
