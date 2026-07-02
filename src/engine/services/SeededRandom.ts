import type { RandomService } from "./RandomService";

export class SeededRandom implements RandomService {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  nextInt(min: number, max: number): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const normalized = ((t ^ (t >>> 14)) >>> 0) / 4294967296;

    return min + Math.floor(normalized * (max - min + 1));
  }
}
