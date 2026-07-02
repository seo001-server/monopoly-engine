import type { RandomService } from "@/engine/services/RandomService";

export class FixedRandomService implements RandomService {
  private index = 0;

  constructor(private readonly values: readonly number[]) {}

  nextInt(min: number, max: number): number {
    const value = this.values[this.index];

    this.index += 1;

    if (value === undefined) {
      return min;
    }

    return Math.min(max, Math.max(min, value));
  }
}
